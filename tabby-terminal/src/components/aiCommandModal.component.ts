import { Component, Input } from '@angular/core'
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap'
import { AICommandService } from '../services/aiCommand.service'
import { ToastrService } from 'ngx-toastr'
import { Subject } from 'rxjs'
import { debounceTime } from 'rxjs/operators'

export interface AICommandResult {
    command: string
    explanation?: string
}

@Component({
    selector: 'ai-command-modal',
    templateUrl: './aiCommandModal.component.pug',
    styleUrls: ['./aiCommandModal.component.scss'],
})
export class AICommandModalComponent {
    @Input() cwd?: string
    @Input() shell?: string

    prompt = ''
    isGenerating = false
    result: AICommandResult | null = null
    error: string | null = null
    
    private promptSubject = new Subject<string>()

    constructor(
        private modalInstance: NgbActiveModal,
        private aiCommand: AICommandService,
        private toastr: ToastrService,
    ) {
        // Debounce prompt changes for auto-generation (optional feature)
        this.promptSubject.pipe(
            debounceTime(500)
        ).subscribe(() => {
            // Could implement auto-generate here
        })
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
                    this.insertCommand()
                }, 500)
            }
        } catch (error: any) {
            this.error = error.message || 'Failed to generate command'
            this.toastr.error(this.error || 'Failed to generate command')
        } finally {
            this.isGenerating = false
        }
    }

    onPromptChange(): void {
        this.promptSubject.next(this.prompt)
    }

    insertCommand(): void {
        if (this.result) {
            this.modalInstance.close(this.result.command)
        }
    }

    cancel(): void {
        this.modalInstance.dismiss()
    }

    executeCommand(): void {
        if (this.result) {
            this.modalInstance.close(this.result.command + '\n') // Add newline to execute
        }
    }
}