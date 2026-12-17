import { Component, type ErrorInfo, type ReactNode } from "react";

import { StatusRecoveryScreen } from "./StateFeedback";

export interface AppErrorBoundaryProps {
    children: ReactNode;
}

interface AppErrorBoundaryState {
    hasError: boolean;
    errorMessage: string | null;
}

export class AppErrorBoundary extends Component<
    AppErrorBoundaryProps,
    AppErrorBoundaryState
> {
    public state: AppErrorBoundaryState = {
        hasError: false,
        errorMessage: null,
    };

    public static getDerivedStateFromError(
        error: Error
    ): AppErrorBoundaryState {
        return {
            hasError: true,
            errorMessage: error.message || "Unexpected application render error.",
        };
    }

    public componentDidCatch(error: Error, info: ErrorInfo): void {
        console.error("Workspace render error boundary caught:", error, info);
    }

    private handleReset = () => {
        this.setState({ hasError: false, errorMessage: null });
    };

    private handleReturnHome = () => {
        window.location.hash = "#";
        this.setState({ hasError: false, errorMessage: null });
    };

    public render(): ReactNode {
        if (this.state.hasError) {
            return (
                <div className="min-h-svh-safe bg-slate-50">
                    <StatusRecoveryScreen
                        variant="crash"
                        message={this.state.errorMessage ?? undefined}
                        onPrimaryAction={this.handleReturnHome}
                        primaryLabel="Return to Dashboard"
                        onSecondaryAction={this.handleReset}
                        secondaryLabel="Reload View"
                    />
                </div>
            );
        }

        return this.props.children;
    }
}