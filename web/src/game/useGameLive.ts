import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { gameKey } from './useGame'

/**
 * Keeps the page live: the server pings every player whenever the game changes
 * (someone joins, picks a hero, starts...), and we re-fetch the game when it does.
 */
export function useGameLive() {
  const queryClient = useQueryClient()

  useEffect(() => {
    let disposed = false
    let retry: ReturnType<typeof setTimeout> | undefined
    const connection = new HubConnectionBuilder()
      .withUrl('/hubs/game')
      .withAutomaticReconnect([0, 1000, 3000, 5000, 10000])
      .configureLogging(LogLevel.Warning)
      .build()

    const refresh = () => {
      void queryClient.invalidateQueries({ queryKey: gameKey })
      void queryClient.invalidateQueries({ queryKey: ['hand'] })
    }

    connection.on('gameChanged', refresh)
    connection.onreconnected(refresh)

    // The first connect can fail if the API is still starting; keep trying.
    const start = () =>
      connection.start().catch(() => {
        if (!disposed) retry = setTimeout(start, 2000)
      })

    void start()

    return () => {
      disposed = true
      clearTimeout(retry)
      void connection.stop()
    }
  }, [queryClient])
}
