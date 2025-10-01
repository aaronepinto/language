import { Injectable } from '@angular/core'
import { ConfigService } from 'tabby-core'
import { AICommandResult } from '../components/aiCommandModal.component'
import OpenAI from 'openai'

export interface AICommandConfig {
    apiKey?: string
    model?: string
    maxTokens?: number
    temperature?: number
}

@Injectable({ providedIn: 'root' })
export class AICommandService {
    private config: AICommandConfig
    private openai: OpenAI

    constructor(
        private configService: ConfigService,
    ) {
        this.config = this.configService.store.aiCommand || {}

        // Initialize OpenRouter client (uses OpenAI SDK)
        this.openai = new OpenAI({
            baseURL: 'https://openrouter.ai/api/v1',
            apiKey: this.config.apiKey || 'PLACEHOLDER_KEY',
            dangerouslyAllowBrowser: true,
            defaultHeaders: {
                'HTTP-Referer': 'https://github.com/Eugeny/tabby',
                'X-Title': 'Tabby Terminal',
            },
        })
    }

    updateApiKey(apiKey: string): void {
        this.config.apiKey = apiKey
        this.configService.store.aiCommand = this.config
        this.configService.save()

        // Recreate client with new key
        this.openai = new OpenAI({
            baseURL: 'https://openrouter.ai/api/v1',
            apiKey: apiKey,
            dangerouslyAllowBrowser: true,
            defaultHeaders: {
                'HTTP-Referer': 'https://github.com/Eugeny/tabby',
                'X-Title': 'Tabby Terminal',
            },
        })
    }

    async generateCommand(
        prompt: string,
        cwd?: string,
        shell?: string
    ): Promise<AICommandResult> {
        const systemPrompt = this.buildSystemPrompt(shell)
        const userPrompt = this.buildUserPrompt(prompt, cwd)

        const startTime = Date.now()
        console.log('[AI Command] API Request:', {
            model: this.config.model || 'google/gemma-2-9b-it',
            prompt,
            cwd,
            shell,
        })

        try {
            const completion = await this.openai.chat.completions.create({
                model: this.config.model || 'google/gemma-2-9b-it',
                max_tokens: this.config.maxTokens || 500,
                temperature: this.config.temperature !== undefined ? this.config.temperature : 0.3,
                messages: [
                    {
                        role: 'system',
                        content: systemPrompt,
                    },
                    {
                        role: 'user',
                        content: userPrompt,
                    },
                ],
                response_format: {
                    type: 'json_schema',
                    json_schema: {
                        name: 'command_response',
                        strict: true,
                        schema: {
                            type: 'object',
                            properties: {
                                command: {
                                    type: 'string',
                                    description: 'The shell command to execute',
                                },
                                explanation: {
                                    type: 'string',
                                    description: 'Brief explanation of what the command does',
                                },
                            },
                            required: ['command'],
                            additionalProperties: false,
                        },
                    },
                },
                provider: {
                    order: ['groq', 'cerebras/fp16'],
                    allow_fallbacks: false,
                },
            } as any)

            const duration = Date.now() - startTime

            // Log detailed response
            console.log('[AI Command] API Response:', {
                duration_ms: duration,
                model: completion.model,
                usage: completion.usage,
                provider: (completion as any).provider,
                id: completion.id,
                created: completion.created,
            })

            const responseText = completion.choices[0]?.message?.content
            if (!responseText) {
                throw new Error('No response from API')
            }

            return this.parseResponse(responseText)
        } catch (error: any) {
            console.error('AI command generation failed:', error)

            // Handle API errors
            if (error.status === 401) {
                throw new Error('Invalid API key. Check your OpenRouter API key in settings.')
            } else if (error.status === 429) {
                throw new Error('Rate limit exceeded. Please try again later.')
            } else if (error.status === 402) {
                throw new Error('Insufficient credits. Add credits to your OpenRouter account.')
            }

            throw new Error(error.message || 'Failed to generate command')
        }
    }

    private buildSystemPrompt(shell?: string): string {
        const shellName = shell || 'bash'

        return `You are an expert ${shellName} command generator. Convert natural language descriptions into ${shellName} commands.

Guidelines:
- Generate accurate, safe ${shellName} commands
- Prefer simple, commonly available tools
- For macOS, use BSD-compatible syntax
- Ensure commands are non-destructive when possible
- Return the command in the "command" field
- Optionally add a brief explanation in the "explanation" field

Your response will be automatically validated as JSON with this schema:
{
  "command": "the shell command",
  "explanation": "what it does (optional)"
}`
    }

    private buildUserPrompt(prompt: string, cwd?: string): string {
        let userPrompt = prompt.trim()
        
        if (cwd) {
            userPrompt += `\n\nCurrent directory: ${cwd}`
        }

        userPrompt += '\n\nGenerate the appropriate command.'
        
        return userPrompt
    }

    private parseResponse(text: string): AICommandResult {
        console.log('[AI Command] Parsing response:', text)

        // With JSON schema, response should be valid JSON
        try {
            const parsed = JSON.parse(text)
            if (parsed.command) {
                console.log('[AI Command] Parsed structured output:', parsed)
                return {
                    command: parsed.command.trim(),
                    explanation: parsed.explanation,
                }
            }
        } catch (e) {
            console.warn('[AI Command] JSON parse failed, trying fallbacks:', e)
        }

        // Fallback: extract JSON from markdown code blocks
        const jsonCodeBlock = text.match(/```(?:json)?\n?([\s\S]*?)\n?```/)
        if (jsonCodeBlock) {
            try {
                const parsed = JSON.parse(jsonCodeBlock[1])
                if (parsed.command) {
                    console.log('[AI Command] Extracted from JSON code block:', parsed.command)
                    return {
                        command: parsed.command.trim(),
                        explanation: parsed.explanation,
                    }
                }
            } catch (e) {
                console.warn('[AI Command] Failed to parse JSON code block:', e)
            }
        }

        // Fallback: extract bash command from code blocks
        const bashCodeBlock = text.match(/```(?:bash|sh)?\n?([\s\S]*?)\n?```/)
        if (bashCodeBlock) {
            console.log('[AI Command] Extracted from bash code block:', bashCodeBlock[1])
            return {
                command: bashCodeBlock[1].trim(),
            }
        }

        // Last resort: use entire response
        console.warn('[AI Command] Using entire response as command (may be incorrect)')
        return {
            command: text.trim(),
        }
    }

    updateConfig(config: Partial<AICommandConfig>): void {
        this.config = { ...this.config, ...config }
        this.configService.store.aiCommand = this.config
        this.configService.save()
    }

    getConfig(): AICommandConfig {
        return { ...this.config }
    }
}