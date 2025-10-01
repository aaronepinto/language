import { Component, Input, Output, EventEmitter, ViewChild, ElementRef, AfterViewInit } from '@angular/core'
import { AICommandService } from '../services/aiCommand.service'

export interface AICommandResult {
    command: string
    explanation?: string
}

@Component({
    selector: 'ai-command-panel',
    templateUrl: './aiCommandModal.component.pug',
    styleUrls: ['./aiCommandModal.component.scss'],
})
export class AICommandModalComponent implements AfterViewInit {
    @Input() cwd?: string
    @Input() shell?: string
    @Output() commandGenerated = new EventEmitter<string>()
    @Output() closed = new EventEmitter<void>()
    @ViewChild('promptInput') promptInput?: ElementRef

    prompt = ''
    isGenerating = false
    result: AICommandResult | null = null
    error: string | null = null

    constructor(
        private aiCommand: AICommandService,
    ) {}

    ngAfterViewInit(): void {
        // Auto-focus input when panel appears
        setTimeout(() => {
            this.promptInput?.nativeElement?.focus()
        }, 100)
    }

    async generate(): Promise<void> {
        if (!this.prompt.trim()) {
            return
        }

        this.isGenerating = true
        this.error = null
        this.result = null

        try {
            this.result = await this.aiCommand.generateCommand(
                this.prompt,
                this.cwd,
                this.shell
            )

            // Auto-insert the command after generation
            if (this.result && this.result.command) {
                console.log('[AI Command] Auto-inserting command:', this.result.command)
                // Small delay so user can see the result
                setTimeout(() => {
                    this.commandGenerated.emit(this.result!.command)
                    this.close()
                }, 500)
            }
        } catch (error: any) {
            console.error('[AI Command] Full error:', error)
            this.error = error.message || error.toString() || 'Failed to generate command'
            // Don't show toast, error is visible in panel
        } finally {
            this.isGenerating = false
        }
    }

    close(): void {
        this.prompt = ''
        this.result = null
        this.error = null
        this.closed.emit()
    }

    retry(): void {
        this.error = null
        this.generate()
    }
}