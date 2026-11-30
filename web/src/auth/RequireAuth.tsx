import { Box, Button, CircularProgress, Typography } from '@mui/material'
import { Navigate, Outlet } from 'react-router-dom'
import { useMe } from './useMe'

export default function RequireAuth() {
  const { data: user, isPending, isError, refetch } = useMe()

  if (isPending)

    return (
      <Box sx={{ display: 'grid', placeItems: 'center', height: '100%' }}>
        <CircularProgress color="primary" />
      </Box>
    )

  // Could not reach the server: say so, rather than pretending the user is logged out.
  if (isError)

    return (
      <Box sx={{ display: 'grid', placeItems: 'center', height: '100%', textAlign: 'center' }}>
        <Box>
          <Typography sx={{ mb: 2 }}>Cannot reach the server.</Typography>
          <Button variant="outlined" onClick={() => refetch()}>
            Try again
          </Button>
        </Box>
      </Box>
    )

  return user ? <Outlet /> : <Navigate to="/login" replace />
}
