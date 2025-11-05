<?php

namespace App\Services;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

/**
 * Modern API Service
 * Centralized API response handling with consistent formatting and error management
 */
class ModernApiService
{
    /**
     * Standard success response format
     */
    public static function success($data = null, string $message = 'Success', int $statusCode = 200, array $meta = []): JsonResponse
    {
        $response = [
            'success' => true,
            'message' => $message,
            'data' => $data,
            'timestamp' => now()->toISOString(),
        ];

        if (!empty($meta)) {
            $response['meta'] = $meta;
        }

        return response()->json($response, $statusCode);
    }

    /**
     * Standard error response format
     */
    public static function error(string $message = 'An error occurred', int $statusCode = 500, array $errors = [], array $meta = []): JsonResponse
    {
        $response = [
            'success' => false,
            'message' => $message,
            'errors' => $errors,
            'timestamp' => now()->toISOString(),
        ];

        if (!empty($meta)) {
            $response['meta'] = $meta;
        }

        return response()->json($response, $statusCode);
    }

    /**
     * Validation error response
     */
    public static function validationError(array $errors, string $message = 'Validation failed'): JsonResponse
    {
        return self::error($message, 422, $errors);
    }

    /**
     * Not found response
     */
    public static function notFound(string $message = 'Resource not found'): JsonResponse
    {
        return self::error($message, 404);
    }

    /**
     * Unauthorized response
     */
    public static function unauthorized(string $message = 'Unauthorized access'): JsonResponse
    {
        return self::error($message, 401);
    }

    /**
     * Forbidden response
     */
    public static function forbidden(string $message = 'Access denied'): JsonResponse
    {
        return self::error($message, 403);
    }

    /**
     * Server error response
     */
    public static function serverError(string $message = 'Internal server error', \Exception $exception = null): JsonResponse
    {
        if ($exception) {
            Log::error('API Server Error: ' . $exception->getMessage(), [
                'exception' => $exception,
                'trace' => $exception->getTraceAsString()
            ]);
        }

        return self::error($message, 500);
    }

    /**
     * Validate request data with custom rules
     */
    public static function validateRequest(Request $request, array $rules, array $messages = []): array
    {
        $validator = Validator::make($request->all(), $rules, $messages);

        if ($validator->fails()) {
            throw new ValidationException($validator);
        }

        return $validator->validated();
    }

    /**
     * Handle exceptions with proper logging and response
     */
    public static function handleException(\Exception $exception, string $context = 'API Request'): JsonResponse
    {
        $statusCode = 500;
        $message = 'An unexpected error occurred';

        if ($exception instanceof ValidationException) {
            $statusCode = 422;
            $message = 'Validation failed';
            $errors = $exception->errors();
        } elseif ($exception instanceof \Illuminate\Auth\AuthenticationException) {
            $statusCode = 401;
            $message = 'Authentication required';
        } elseif ($exception instanceof \Illuminate\Auth\Access\AuthorizationException) {
            $statusCode = 403;
            $message = 'Access denied';
        } elseif ($exception instanceof \Illuminate\Database\Eloquent\ModelNotFoundException) {
            $statusCode = 404;
            $message = 'Resource not found';
        }

        Log::error("{$context}: " . $exception->getMessage(), [
            'exception' => $exception,
            'status_code' => $statusCode,
            'context' => $context
        ]);

        return self::error($message, $statusCode, $errors ?? []);
    }

    /**
     * Paginate data with modern format
     */
    public static function paginate($data, int $perPage = 15, int $currentPage = 1): array
    {
        $total = $data->count();
        $lastPage = ceil($total / $perPage);
        $offset = ($currentPage - 1) * $perPage;
        
        $items = $data->skip($offset)->take($perPage)->get();

        return [
            'data' => $items,
            'pagination' => [
                'current_page' => $currentPage,
                'per_page' => $perPage,
                'total' => $total,
                'last_page' => $lastPage,
                'has_more' => $currentPage < $lastPage,
                'from' => $offset + 1,
                'to' => min($offset + $perPage, $total)
            ]
        ];
    }

    /**
     * Transform data with modern structure
     */
    public static function transformData($data, array $transformers = []): array
    {
        if (is_null($data)) {
            return null;
        }

        if (is_array($data) || $data instanceof \Illuminate\Support\Collection) {
            return collect($data)->map(function ($item) use ($transformers) {
                return self::applyTransformers($item, $transformers);
            })->toArray();
        }

        return self::applyTransformers($data, $transformers);
    }

    /**
     * Apply transformers to data
     */
    private static function applyTransformers($data, array $transformers): array
    {
        $transformed = [];

        foreach ($transformers as $key => $transformer) {
            if (is_callable($transformer)) {
                $transformed[$key] = $transformer($data);
            } elseif (is_string($transformer) && method_exists($data, $transformer)) {
                $transformed[$key] = $data->$transformer();
            } elseif (is_string($transformer) && isset($data->$transformer)) {
                $transformed[$key] = $data->$transformer;
            }
        }

        return $transformed;
    }

    /**
     * Cache response with TTL
     */
    public static function cacheResponse(string $key, callable $callback, int $ttl = 3600)
    {
        return cache()->remember($key, $ttl, $callback);
    }

    /**
     * Rate limiting response
     */
    public static function rateLimitExceeded(string $message = 'Too many requests'): JsonResponse
    {
        return self::error($message, 429, [], [
            'retry_after' => 60
        ]);
    }
}
