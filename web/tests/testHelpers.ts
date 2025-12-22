// Helper pour créer des arguments de loader/action compatibles avec React Router v7
export function createLoaderArgs<T extends Record<string, any>>(args: {
    params?: Record<string, string>;
    request: Request;
    context?: Record<string, any>;
}): T {
    return {
        params: args.params || {},
        request: args.request,
        context: args.context || {},
        unstable_pattern: '' // Requis par React Router v7
    } as T;
}

export function createActionArgs<T extends Record<string, any>>(args: {
    params?: Record<string, string>;
    request: Request;
    context?: Record<string, any>;
}): T {
    return {
        params: args.params || {},
        request: args.request,
        context: args.context || {},
        unstable_pattern: '' // Requis par React Router v7
    } as T;
}
