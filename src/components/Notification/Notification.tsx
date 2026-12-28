
'use client'

import React, { useEffect } from 'react'
import { motion } from 'framer-motion'
import {
    CheckCircle2,
    Info,
    AlertTriangle,
    XCircle,
    Mail,
    Bell,
    X,
} from 'lucide-react'

import {
    NotificationItem,
    NotificationType,
} from './Notification.type'

interface NotificationProps extends NotificationItem {
    onDismiss: () => void
}

const notificationStyles: Record<
    NotificationType,
    {
        icon: React.ElementType
        iconColor: string
        iconBg: string
        progressColor: string
    }
> = {
    default: {
        icon: Bell,
        iconColor: 'text-gray-600 dark:text-gray-300',
        iconBg: 'bg-gray-100 dark:bg-gray-800',
        progressColor: 'bg-gray-500',
    },
    success: {
        icon: CheckCircle2,
        iconColor: 'text-emerald-600 dark:text-emerald-400',
        iconBg: 'bg-emerald-50 dark:bg-emerald-950/50',
        progressColor: 'bg-emerald-500',
    },
    info: {
        icon: Info,
        iconColor: 'text-blue-600 dark:text-blue-400',
        iconBg: 'bg-blue-50 dark:bg-blue-950/50',
        progressColor: 'bg-blue-500',
    },
    warning: {
        icon: AlertTriangle,
        iconColor: 'text-amber-600 dark:text-amber-400',
        iconBg: 'bg-amber-50 dark:bg-amber-950/50',
        progressColor: 'bg-amber-500',
    },
    error: {
        icon: XCircle,
        iconColor: 'text-red-600 dark:text-red-400',
        iconBg: 'bg-red-50 dark:bg-red-950/50',
        progressColor: 'bg-red-500',
    },
    message: {
        icon: Mail,
        iconColor: 'text-purple-600 dark:text-purple-400',
        iconBg: 'bg-purple-50 dark:bg-purple-950/50',
        progressColor: 'bg-purple-500',
    },
}

const Notification = ({
    title,
    description,
    variant,
    autoDismiss = true,
    dissmissTimer = 4000,
    icon,
    onDismiss,
}: NotificationProps) => {

    useEffect(() => {
        if (!autoDismiss) return

        const timer = setTimeout(onDismiss, dissmissTimer)

        return () => clearTimeout(timer)
    }, [autoDismiss, dissmissTimer, onDismiss])

    const styles = notificationStyles[variant]

    const Icon = styles.icon

    return (
        <motion.div
            layout
            initial={{
                opacity: 0,
                x: 40,
                scale: 0.95,
            }}
            animate={{
                opacity: 1,
                x: 0,
                scale: 1,
            }}
            exit={{
                opacity: 0,
                x: 40,
                scale: 0.95,
            }}
            transition={{
                duration: 0.25,
                ease: 'easeOut',
            }}
            role={variant === 'error' ? 'alert' : 'status'}
            aria-live={variant === 'error' ? 'assertive' : 'polite'}
            className="
                pointer-events-auto
                relative
                w-full max-w-[360px]
                overflow-hidden
                rounded-2xl
                border border-gray-200
                bg-white
                p-5
                text-center
                shadow-[0_10px_40px_rgba(0,0,0,0.10)]
                dark:border-gray-800
                dark:bg-gray-950
            "
        >
            {/* Close Button */}
            <button
                type="button"
                onClick={onDismiss}
                aria-label="Close notification"
                className="
                    absolute right-3 top-3
                    rounded-lg p-1.5
                    text-gray-400
                    transition-colors
                    hover:bg-gray-100
                    hover:text-gray-700
                    dark:hover:bg-gray-800
                    dark:hover:text-white
                "
            >
                <X size={17} />
            </button>

            {/* Notification Icon */}
            <div className="flex justify-center">
                <div
                    className={`
                        flex h-12 w-12
                        items-center justify-center
                        rounded-2xl
                        ${styles.iconBg}
                    `}
                >
                    {icon ? (
                        icon
                    ) : (
                        <Icon
                            size={25}
                            strokeWidth={2}
                            className={styles.iconColor}
                        />
                    )}
                </div>
            </div>

            {/* Notification Title */}
            <h3 className="
                mt-4
                text-base
                font-semibold
                tracking-tight
                text-gray-900
                dark:text-white
            ">
                {title || 'Notification'}
            </h3>

            {/* Notification Description */}
            {description && (
                <p className="
                    mt-2
                    text-sm
                    leading-relaxed
                    text-gray-500
                    dark:text-gray-400
                ">
                    {description}
                </p>
            )}

            {/* Auto Dismiss Progress Bar */}
            {autoDismiss && (
                <div className="
                    absolute bottom-0 left-0
                    h-1 w-full
                    bg-gray-100
                    dark:bg-gray-800
                ">
                    <motion.div
                        initial={{ width: '100%' }}
                        animate={{ width: '0%' }}
                        transition={{
                            duration: dissmissTimer / 1000,
                            ease: 'linear',
                        }}
                        className={`h-full ${styles.progressColor}`}
                    />
                </div>
            )}
        </motion.div>
    )
}

export default Notification
