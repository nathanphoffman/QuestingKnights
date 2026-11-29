import { CircularProgress, Box } from '@mui/material'
import { Navigate, Outlet } from 'react-router-dom'
import { useMe } from './useMe'

export default function RequireAuth() {
  const { data: user, isPending } = useMe()
  if (isPending)
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', height: '100%' }}>
        <CircularProgress color="primary" />
      </Box>
    )
  return user ? <Outlet /> : <Navigate to="/login" replace />
}
