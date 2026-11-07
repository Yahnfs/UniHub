import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * useLiveData — corrige o problema de painéis "presos" com dados antigos.
 *
 * Antes, cada página buscava os dados uma única vez ao montar
 * (useEffect com array de dependências vazio) e nunca mais revalidava.
 * Isso causava dois sintomas relatados:
 *   1) Demora para uma proposta aparecer no painel de outra pessoa —
 *      na prática os dados só eram buscados de novo se a página fosse
 *      completamente recarregada.
 *   2) "Nenhum evento" aparecendo mesmo quando havia atividades — o
 *      componente reaproveitado pelo React Router mantinha o estado
 *      antigo (ex.: de uma resposta vazia anterior) sem refazer a busca.
 *
 * Este hook resolve isso revalidando automaticamente quando:
 *   - a página volta a ficar visível (troca de aba, volta de outra tela)
 *   - a janela recupera o foco
 *   - a cada `intervalMs` (poll leve em segundo plano)
 *   - manualmente, via a função `refresh` retornada
 *
 * Combinado com o modo WAL no backend (que elimina o lock entre leitura
 * e escrita), o resultado prático é que qualquer alteração feita por um
 * veterano, professor ou admin aparece nos outros painéis em poucos
 * segundos, sem precisar recarregar a página manualmente.
 */
export function useLiveData(fetcher, { intervalMs = 8000, deps = [] } = {}) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher

  const load = useCallback(async (isBackground = false) => {
    if (!isBackground) setLoading(true)
    try {
      const result = await fetcherRef.current()
      setData(result)
      setError(null)
    } catch (e) {
      setError(e)
    } finally {
      if (!isBackground) setLoading(false)
    }
  }, [])

  useEffect(() => {
    load(false)

    const onVisible = () => {
      if (document.visibilityState === 'visible') load(true)
    }
    const onFocus = () => load(true)

    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onFocus)
    const interval = setInterval(() => load(true), intervalMs)

    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onFocus)
      clearInterval(interval)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  return { data, loading, error, refresh: () => load(false) }
}
