import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common'
import type { Request, Response } from 'express'

const DB_NETWORK_ERROR_CODES = new Set([
  'ENOTFOUND',
  'EAI_AGAIN',
  'ECONNREFUSED',
  'ETIMEDOUT',
  'ENETUNREACH',
  'EHOSTUNREACH',
  'ECONNRESET',
])

function extractDbNetworkDetails(exception: unknown): string | null {
  if (!exception || typeof exception !== 'object') return null
  const err = exception as { code?: unknown; message?: unknown; errors?: unknown; cause?: unknown }
  if (typeof err.code === 'string' && DB_NETWORK_ERROR_CODES.has(err.code)) {
    return typeof err.message === 'string' && err.message ? err.message : err.code
  }
  if (Array.isArray(err.errors)) {
    for (const inner of err.errors) {
      const match = extractDbNetworkDetails(inner)
      if (match) return match
    }
  }
  if (err.cause) {
    const match = extractDbNetworkDetails(err.cause)
    if (match) return match
  }
  if (typeof err.message === 'string') {
    for (const code of DB_NETWORK_ERROR_CODES) {
      if (err.message.includes(code)) return err.message
    }
  }
  return null
}

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const context = host.switchToHttp()
    const request = context.getRequest<Request>()
    const response = context.getResponse<Response>()
    const networkDetail = exception instanceof HttpException ? null : extractDbNetworkDetails(exception)
    const status = exception instanceof HttpException
      ? exception.getStatus()
      : networkDetail
        ? HttpStatus.SERVICE_UNAVAILABLE
        : HttpStatus.INTERNAL_SERVER_ERROR
    const raw = exception instanceof HttpException ? exception.getResponse() : null
    const message = typeof raw === 'string'
      ? raw
      : raw && typeof raw === 'object' && 'message' in raw
        ? (raw as { message: string | string[] }).message
        : networkDetail
          ? 'Database server could not be reached. Please check your internet connection to Neon PostgreSQL and try again.'
          : exception instanceof Error && status < 500
            ? exception.message
            : 'An unexpected server error occurred.'
    response.status(status).json({ error: Array.isArray(message) ? message.join(', ') : message })
    if (status >= 500 && exception instanceof Error) {
      // Avoid logging request bodies or credentials.
      const detail = networkDetail || exception.message || (exception instanceof AggregateError ? exception.errors.map((e) => (e instanceof Error ? e.message : String(e))).join('; ') : '')
      process.stderr.write(`[API] ${request.method} ${request.path}: ${exception.name}: ${detail}\n`)
    }
  }
}
