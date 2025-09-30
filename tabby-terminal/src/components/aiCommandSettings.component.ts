import { Component } from '@angular/core'
import { AICommandService } from '../services/aiCommand.service'
import { ToastrService } from 'ngx-toastr'

@Component({
    selector: 'ai-command-settings',
    templateUrl: './aiCommandSettings.component.pug',
    styleUrls: ['./aiCommandSettings.component.scss'],
})
export class AICommandSettingsComponent {
    config: any

    models = [
        { id: 'meta-llama/llama-4-scout', name: 'Llama 4 Scout (Groq - Fast & Cheap)', provider: 'Groq' },
        { id: 'qwen/qwen3-32b', name: 'Qwen 3 32B (Groq - Fast)', provider: 'Groq' },
        { id: 'google/gemma-2-9b-it', name: 'Gemma 2 9B (Groq - Fastest)', provider: 'Groq' },
        { id: 'openai/gpt-4o', name: 'GPT-4o (Most Capable)', provider: 'OpenAI' },
        { id: 'openai/gpt-4o-mini', name: 'GPT-4o Mini (Fast & Cheap)', provider: 'OpenAI' },
        { id: 'anthropic/claude-sonnet-4-20250514', name: 'Claude Sonnet 4', provider: 'Anthropic' },
    ]

    constructor(
        private aiCommand: AICommandService,
        private toastr: ToastrService,
    ) {
        console.log('[AI Command Settings] Component constructor called')
        this.config = this.aiCommand.getConfig()
        console.log('[AI Command Settings] Config loaded:', this.config)

        // Set defaults if not configured
        if (!this.config.model) {
            this.config.model = 'meta-llama/llama-4-scout'
        }
        if (this.config.maxTokens === undefined) {
            this.config.maxTokens = 500
        }
        if (this.config.temperature === undefined) {
            this.config.temperature = 0.3
        }
        if (!this.config.apiKey) {
            this.config.apiKey = ''
        }
        console.log('[AI Command Settings] Config with defaults:', this.config)
    }

    saveApiKey(): void {
        if (!this.config.apiKey || this.config.apiKey.trim().length === 0) {
            this.toastr.error('Please enter an API key')
            return
        }
        this.aiCommand.updateApiKey(this.config.apiKey)
        this.toastr.success('API key saved')
    }

    save(): void {
        // Validate configuration
        if (this.config.maxTokens < 100 || this.config.maxTokens > 4000) {
            this.toastr.error('Max tokens must be between 100 and 4000')
            return
        }

        if (this.config.temperature < 0 || this.config.temperature > 1) {
            this.toastr.error('Temperature must be between 0 and 1')
            return
        }

        this.aiCommand.updateConfig(this.config)
        this.toastr.success('AI command settings saved')
    }

    resetToDefaults(): void {
        this.config = {
            model: 'claude-sonnet-4-5-20250929',
            maxTokens: 500,
            temperature: 0.3,
        }
        this.save()
    }
}