export class AppError extends Error {
    constructor(message, statusCode = 500, details = null) {
        super(message);
        this.statusCode = statusCode;
        this.details = details;
        this.isOperational = true;
    }
}

export const notFound = (req, _res, next) => {
    next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

export const errorHandler = (err, _req, res, _next) => {
    let statusCode = err.statusCode || 500;
    let message = err.message || "Internal server error";
    const details = err.details || undefined;

    // Invalid JSON body
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        statusCode = 400;
        message = "Invalid JSON payload";
    }

    // Prisma known request errors
    if (err.code === "P2002") {
        statusCode = 409;
        const fields = Array.isArray(err.meta?.target) ? err.meta.target.join(", ") : "field";
        message = `A record with this ${fields} already exists.`;
    } else if (err.code === "P2025") {
        statusCode = 404;
        message = "Requested record was not found.";
    }

    // JWT errors
    if (err.name === "JsonWebTokenError") {
        statusCode = 401;
        message = "Invalid authentication token.";
    } else if (err.name === "TokenExpiredError") {
        statusCode = 401;
        message = "Authentication token has expired.";
    }

    if (statusCode >= 500) {
        console.error("[Server Error]", err);
    }

    res.status(statusCode).json({
        message,
        ...(details || {}),
        ...(process.env.NODE_ENV !== "production" && statusCode >= 500
            ? { stack: err.stack }
            : {}),
    });
};
