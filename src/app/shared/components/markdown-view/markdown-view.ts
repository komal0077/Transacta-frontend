import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { InlineSegment, MarkdownBlock, parseMarkdown } from '../../util/markdown';

@Component({
  selector: 'app-markdown-view',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (block of blocks(); track $index) {
      @switch (block.kind) {
        @case ('heading') {
          @switch (block.level) {
            @case (1) { <h1><ng-container *ngTemplateOutlet="inline; context: { $implicit: block.segments }" /></h1> }
            @case (2) { <h2><ng-container *ngTemplateOutlet="inline; context: { $implicit: block.segments }" /></h2> }
            @case (3) { <h3><ng-container *ngTemplateOutlet="inline; context: { $implicit: block.segments }" /></h3> }
            @default { <h4><ng-container *ngTemplateOutlet="inline; context: { $implicit: block.segments }" /></h4> }
          }
        }
        @case ('paragraph') {
          <p><ng-container *ngTemplateOutlet="inline; context: { $implicit: block.segments }" /></p>
        }
        @case ('list') {
          @if (block.ordered) {
            <ol>
              @for (item of block.items; track $index) {
                <li><ng-container *ngTemplateOutlet="inline; context: { $implicit: item }" /></li>
              }
            </ol>
          } @else {
            <ul>
              @for (item of block.items; track $index) {
                <li><ng-container *ngTemplateOutlet="inline; context: { $implicit: item }" /></li>
              }
            </ul>
          }
        }
        @case ('code') {
          <pre><code>{{ block.text }}</code></pre>
        }
        @case ('rule') {
          <hr>
        }
      }
    }

    <ng-template #inline let-segments>
      @for (seg of segments; track $index) {
        @switch (seg.kind) {
          @case ('bold') { <strong>{{ seg.text }}</strong> }
          @case ('italic') { <em>{{ seg.text }}</em> }
          @case ('code') { <code>{{ seg.text }}</code> }
          @default { <span>{{ seg.text }}</span> }
        }
      }
    </ng-template>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      p, h1, h2, h3, h4, ul, ol, pre {
        margin: 0 0 8px 0;
      }
      p:last-child, ul:last-child, ol:last-child, pre:last-child {
        margin-bottom: 0;
      }
      h1, h2, h3, h4 {
        font-weight: 700;
        line-height: 1.3;
      }
      h1 { font-size: 1.15em; }
      h2 { font-size: 1.1em; }
      h3 { font-size: 1.05em; }
      h4 { font-size: 1em; }
      ul, ol {
        padding-left: 1.3em;
      }
      li {
        margin-bottom: 4px;
      }
      li:last-child {
        margin-bottom: 0;
      }
      code {
        font-family: var(--font-mono, monospace);
        background: var(--bg-chip, rgba(127, 127, 127, 0.15));
        border-radius: 4px;
        padding: 1px 5px;
        font-size: 0.92em;
      }
      pre {
        background: var(--bg-chip, rgba(127, 127, 127, 0.15));
        border-radius: 8px;
        padding: 10px 12px;
        overflow-x: auto;
      }
      pre code {
        background: transparent;
        padding: 0;
      }
      hr {
        border: none;
        border-top: 1px solid var(--border-subtle, rgba(127, 127, 127, 0.2));
        margin: 8px 0;
      }
    `
  ]
})
export class MarkdownView {
  readonly content = input<string>('');
  readonly blocks = computed<MarkdownBlock[]>(() => parseMarkdown(this.content()));
}

export type { InlineSegment, MarkdownBlock };
