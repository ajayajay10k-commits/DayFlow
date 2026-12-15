export function notFound(_request, response) {
  response.status(404).json({ error: { code: 'NOT_FOUND', message: 'The requested resource was not found.' } })
}

export function errorHandler(error, _request, response, _next) {
  if (error?.name === 'ZodError') {
    return response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Please check the information and try again.',
        details: error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
      },
    })
  }

  if (error?.code === 'P2002') {
    return response.status(409).json({ error: { code: 'CONFLICT', message: 'An account with this email already exists.' } })
  }

  if (error?.code === 'P2025') {
    return response.status(404).json({ error: { code: 'NOT_FOUND', message: 'The requested item was not found.' } })
  }

  console.error(error)
  return response.status(error.status || 500).json({
    error: {
      code: error.code || 'INTERNAL_ERROR',
      message: error.status ? error.message : 'Something went wrong. Please try again.',
    },
  })
}
