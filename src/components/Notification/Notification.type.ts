import type { ReactNode } from 'react'

// Notification variants
export enum NotificationType {
    default = 'default',
    success = 'success',
    info = 'info',
    warning = 'warning',
    error = 'error',
    message = 'message',
}

export type NotificationPosition =
    | 'topright'
    | 'topleft'
    | 'bottomright'
    | 'bottomleft'
    | 'topcenter'
    | 'bottomcenter'

export interface NotificationInput {
    title?: string
    description?: string
    primaryAction?: ReactNode
    secondaryAction?: ReactNode
    autoDismiss?: boolean
    dissmissTimer?: number
    icon?: ReactNode
    avatar?: ReactNode
    position?: NotificationPosition
    uniqueId?: number
}

export interface NotificationItem extends NotificationInput {
    id: number
    variant: NotificationType
}

export interface NotificationMethods {
    default: (props: NotificationInput) => void
    success: (props: NotificationInput) => void
    info: (props: NotificationInput) => void
    warning: (props: NotificationInput) => void
    error: (props: NotificationInput) => void
    message: (props: NotificationInput) => void
}

export interface NotificationContextType {
    notification: NotificationMethods
    notifications: NotificationItem[]
    dismiss: (id: number) => void
    dismissAll: () => void
}