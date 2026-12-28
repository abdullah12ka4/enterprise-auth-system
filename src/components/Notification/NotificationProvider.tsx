
'use client'

import React, {
    createContext,
    ReactNode,
    useCallback,
    useContext,
    useMemo,
    useRef,
    useState,
} from 'react'

import { AnimatePresence } from 'framer-motion'

import Notification from './Notification'

import {
    NotificationContextType,
    NotificationInput,
    NotificationItem,
    NotificationMethods,
    NotificationType,
    NotificationPosition,
} from './Notification.type'


// ==========================================
// Notification Context
// ==========================================

const NotificationContext =
    createContext<NotificationContextType | null>(null)


// ==========================================
// Notification Provider
// ==========================================

export const NotificationProvider = ({
    children,
}: {
    children: ReactNode
}) => {
    const idRef = useRef(0)

    const [notifications, setNotifications] = useState<
        NotificationItem[]
    >([])


    // --------------------------------------
    // Create Notification
    // --------------------------------------

    const createNotification = useCallback(
        (
            props: NotificationInput,
            variant: NotificationType
        ) => {
            const id = ++idRef.current

            const {
                uniqueId,
                ...notificationProps
            } = props

            setNotifications((previous) => {

                // Prevent duplicate notifications
                if (uniqueId !== undefined) {
                    const exists = previous.some(
                        (item) => item.uniqueId === uniqueId
                    )

                    if (exists) return previous
                }

                const newNotification: NotificationItem = {
                    ...notificationProps,
                    uniqueId,
                    id,
                    variant,
                    autoDismiss: props.autoDismiss ?? true,
                    dissmissTimer: props.dissmissTimer ?? 4000,
                    position: props.position ?? 'topright',
                }

                return [...previous, newNotification]
            })
        },
        []
    )


    // --------------------------------------
    // Dismiss Single Notification
    // --------------------------------------

    const dismiss = useCallback((id: number) => {
        setNotifications((previous) =>
            previous.filter((item) => item.id !== id)
        )
    }, [])


    // --------------------------------------
    // Dismiss All Notifications
    // --------------------------------------

    const dismissAll = useCallback(() => {
        setNotifications([])
    }, [])


    // --------------------------------------
    // Notification Methods
    // --------------------------------------

    const notification = useMemo<NotificationMethods>(
        () => ({
            default: (props) =>
                createNotification(props, NotificationType.default),

            success: (props) =>
                createNotification(props, NotificationType.success),

            info: (props) =>
                createNotification(props, NotificationType.info),

            warning: (props) =>
                createNotification(props, NotificationType.warning),

            error: (props) =>
                createNotification(props, NotificationType.error),

            message: (props) =>
                createNotification(props, NotificationType.message),
        }),
        [createNotification]
    )


    // --------------------------------------
    // Context Value
    // --------------------------------------

    const value = useMemo(
        () => ({
            notification,
            notifications,
            dismiss,
            dismissAll,
        }),
        [
            notification,
            notifications,
            dismiss,
            dismissAll,
        ]
    )


    return (
        <NotificationContext.Provider value={value}>

            {children}

            <NotificationContainer />

        </NotificationContext.Provider>
    )
}


// ==========================================
// Notification Container
// ==========================================

const NotificationContainer = () => {
    const context = useContext(NotificationContext)

    if (!context) return null

    const { notifications, dismiss } = context


    // --------------------------------------
    // Available Notification Positions
    // --------------------------------------

    const positions: NotificationPosition[] = [
        'topright',
        'topleft',
        'topcenter',
        'bottomright',
        'bottomleft',
        'bottomcenter',
    ]


    // --------------------------------------
    // Position Styles
    // --------------------------------------

    const positionStyles: Record<NotificationPosition, string> = {
        topright: `
            top-5 right-5
            items-end
        `,

        topleft: `
            top-5 left-5
            items-start
        `,

        topcenter: `
            top-5 left-1/2
            -translate-x-1/2
            items-center
        `,

        bottomright: `
            bottom-5 right-5
            items-end
        `,

        bottomleft: `
            bottom-5 left-5
            items-start
        `,

        bottomcenter: `
            bottom-5 left-1/2
            -translate-x-1/2
            items-center
        `,
    }


    // --------------------------------------
    // Render Notifications
    // --------------------------------------

    return (
        <>
            {positions.map((position) => {

                const positionNotifications = notifications.filter(
                    (item) => item.position === position
                )

                if (positionNotifications.length === 0) return null

                return (
                    <div
                        key={position}
                        aria-label={`${position} notifications`}
                        className={`
                            fixed
                            z-[99999]

                            flex
                            flex-col
                            gap-3

                            w-[calc(100vw-2rem)]
                            max-w-[360px]

                            pointer-events-none

                            ${positionStyles[position]}
                        `}
                    >

                        {/* Animate notification entrance and exit */}
                        <AnimatePresence
                            initial={false}
                            mode="sync"
                        >

                            {positionNotifications.map((item) => (

                                <Notification
                                    key={item.id}
                                    {...item}
                                    onDismiss={() => dismiss(item.id)}
                                />

                            ))}

                        </AnimatePresence>

                    </div>
                )
            })}
        </>
    )
}


// ==========================================
// Custom Notification Hook
// ==========================================

export const useNotification = () => {
    const context = useContext(NotificationContext)

    if (!context) {
        throw new Error(
            'useNotification must be used inside NotificationProvider'
        )
    }

    return context
}
