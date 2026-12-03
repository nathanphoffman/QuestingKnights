import { Alert, Box, ThemeProvider, Button, Link, Paper, Stack, TextField, Typography } from '@mui/material'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Link as RouterLink, Navigate, useNavigate } from 'react-router-dom'
import { errorMessage, guest, login, register } from '../api/client'
import { meKey, useMe } from '../auth/useMe'
import { TABLE_BACKGROUND, vellumTheme } from '../theme'

const MIN_USER_NAME_LENGTH = 3
const MIN_PASSWORD_LENGTH = 8

interface FormValues {
  userName: string
  email: string
  password: string
}

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const isLogin = mode === 'login'
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: me } = useMe()
  const {
    register: field,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>()

  const submit = useMutation({
    mutationFn: (values: FormValues) =>
      isLogin ? login(values.userName, values.password) : register(values.userName, values.email, values.password),
    onSuccess: (user) => {
      queryClient.setQueryData(meKey, user)
      navigate('/', { replace: true })
    },
  })

  const solo = useMutation({
    mutationFn: guest,
    onSuccess: (user) => {
      queryClient.setQueryData(meKey, user)
      navigate('/', { replace: true })
    },
  })

  if (me) return <Navigate to="/" replace />

  return (
    <Box
      sx={{
        minHeight: '100%', display: 'grid', placeItems: 'center', p: 2,
        background: TABLE_BACKGROUND,
      }}

    >
      <ThemeProvider theme={vellumTheme}>
      <Paper
        component="form"
        onSubmit={handleSubmit((values) => submit.mutate(values))}
        noValidate
        elevation={8}
        sx={{ p: 4, width: '100%', maxWidth: 400, color: '#2b1d12', border: '3px double #b8892b' }}
      >
        <Stack spacing={2.5}>
          <Typography variant="h3" component="h1" align="center" sx={{ color: '#8e2318' }}>
            Questing Knights
          </Typography>
          <Typography align="center" sx={{ fontStyle: 'italic', mt: '-8px !important' }}>
            {isLogin ? 'Sign in to join the table' : 'Create your knight'}
          </Typography>

          {(submit.isError || solo.isError) && <Alert severity="error">{errorMessage(submit.error ?? solo.error)}</Alert>}

          <TextField
            slotProps={{ inputLabel: { shrink: true } }}
            label={isLogin ? 'Name or email' : 'Knight name'}
            autoComplete="username"
            error={!!errors.userName}
            helperText={errors.userName?.message}
            {...field('userName', {
              required: 'Required',
              ...(!isLogin && { minLength: { value: MIN_USER_NAME_LENGTH, message: `At least ${MIN_USER_NAME_LENGTH} characters` } }),
            })}

          />
          {!isLogin && (
            <TextField
            slotProps={{ inputLabel: { shrink: true } }}
              label="Email"
              type="email"
              autoComplete="email"
              error={!!errors.email}
              helperText={errors.email?.message}
              {...field('email', { required: 'Required', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Not a valid email' } })}
            />
          )}

          <TextField
            slotProps={{ inputLabel: { shrink: true } }}
            label="Password"
            type="password"
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            error={!!errors.password}
            helperText={errors.password?.message}
            {...field('password', {
              required: 'Required',
              ...(!isLogin && { minLength: { value: MIN_PASSWORD_LENGTH, message: `At least ${MIN_PASSWORD_LENGTH} characters` } }),
            })}

          />

          <Button type="submit" variant="contained" size="large" disabled={submit.isPending}
            sx={{ bgcolor: '#8e2318', color: '#f6ebcf', '&:hover': { bgcolor: '#a82a1c' } }}>
            {isLogin ? 'Sign in' : 'Create account'}
          </Button>

          <Button variant="outlined" size="large" disabled={solo.isPending} onClick={() => solo.mutate()}
            sx={{ color: '#8e2318', borderColor: '#8e2318' }}>
            Play solo (no account)
          </Button>

          <Typography align="center" variant="body2">
            {isLogin ? 'New here? ' : 'Already a knight? '}
            <Link component={RouterLink} to={isLogin ? '/register' : '/login'} sx={{ color: '#8e2318' }}>
              {isLogin ? 'Create an account' : 'Sign in'}
            </Link>
          </Typography>
        </Stack>
      </Paper>
      </ThemeProvider>
    </Box>
  )
}
