/// <reference types="vite/client" />
declare module 'virtual:glass-docs' {
  export interface Prop {
    key: string
    type: string
    required: boolean
    doc: string
    initial?: string
  }
  export const api: Record<string, Prop[]>
  export const examples: Record<string, string>
  export const linked: Record<string, Prop[]>
  export const aliases: Record<string, string>
}
