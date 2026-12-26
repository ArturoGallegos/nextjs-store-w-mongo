declare module 'virtual-window' {
  import * as React from 'react'

  export interface VirtualWindowConfigure {
    expectedSize: number
    scrollingElement?: HTMLDivElement
  }

  export interface VirtualWindowProps<T = unknown> {
    children?: React.ReactNode
    className?: string
    item?: React.ReactElement
    itemSize?: number
    keyFn?: (item: T) => React.Key
    list?: T[]
    onConfigure?: (config: VirtualWindowConfigure) => void
    onVisibleChanged?: (first: unknown, last: unknown) => void
    overscan?: number
    pass?: string
    totalCount?: number
  }

  export function VirtualWindow<T = unknown>(props: VirtualWindowProps<T>): JSX.Element
}
