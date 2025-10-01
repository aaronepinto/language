import { Component } from '@angular/core'
import { AICommandService } from '../services/aiCommand.service'

@Component({
    selector: 'ai-command-settings',
    templateUrl: './aiCommandSettings.component.pug',
    styleUrls: ['./aiCommandSettings.component.scss'],
})
export class AICommandSettingsComponent {
    config: any

    models = [
        { id: 'llama-3.1-8b-instant', name: 'Llama 3.1 8B Instant (Fastest)', speed: '~500 tok/s' },
        { id: 'gemma2-9b-it', name: 'Gemma 2 9B IT (Very Fast)', speed: '~450 tok/s' },
        { id: 'llama-3.3-70b-versatile', name: 'Llama 3.3 70B (Most Capable)', speed: '~300 tok/s' },
        { id: 'meta-llama/llama-4-scout-17b-16e-instruct', name: 'Llama 4 Scout (Preview)', speed: '~400 tok/s' },
        { id: 'meta-llama/llama-4-maverick-17b-128e-instruct', name: 'Llama 4 Maverick (Preview)', speed: '~400 tok/s' },
    ]

    constructor(
        private aiCommand: AICommandService,
    ) {
        console.log('[AI Command Settings] Component constructor called')
        this.config = this.aiCommand.getConfig()
        console.log('[AI Command Settings] Config loaded:', this.config)

        // Set defaults if not configured
        if (!this.config.model) {
            this.config.model = 'llama-3.1-8b-instant'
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

    onApiKeyChange(): void {
        if (this.config.apiKey && this.config.apiKey.trim().length > 0) {
            this.aiCommand.updateApiKey(this.config.apiKey)
        }
    }

    save(): void {
        // Validate and auto-save
        if (this.config.maxTokens < 100 || this.config.maxTokens > 4000) {
            this.config.maxTokens = Math.max(100, Math.min(4000, this.config.maxTokens))
        }

        if (this.config.temperature < 0 || this.config.temperature > 1) {
            this.config.temperature = Math.max(0, Math.min(1, this.config.temperature))
        }

        this.aiCommand.updateConfig(this.config)
    }
}