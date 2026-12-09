import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from './api'
import { ApiError } from './api-error'
import { useFetch } from './useFetch'

// api() diganti fungsi palsu supaya tes bisa mengatur kapan tiap request selesai.
vi.mock('./api', () => ({ api: vi.fn() }))
const apiPalsu = vi.mocked(api)

/** Promise yang bisa diselesaikan dari luar, untuk meniru respons yang datang terlambat. */
function tunda<T>() {
  let selesai!: (v: T) => void
  const promise = new Promise<T>((r) => { selesai = r })
  return { promise, selesai }
}

beforeEach(() => apiPalsu.mockReset())

describe('useFetch', () => {
  it('memuat data: isLoading true lalu data terisi', async () => {
    apiPalsu.mockResolvedValue({ total: 3 })
    const { result } = renderHook(() => useFetch<{ total: number }>('/pendaftaran'))
    expect(result.current.isLoading).toBe(true)
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.data).toEqual({ total: 3 })
    expect(result.current.error).toBeNull()
  })

  it('path null → tidak memuat apa pun', () => {
    const { result } = renderHook(() => useFetch(null))
    expect(apiPalsu).not.toHaveBeenCalled()
    expect(result.current.isLoading).toBe(false)
  })

  it('ganti query dua kali cepat → hanya data query terakhir yang tampil', async () => {
    const lama = tunda<string>()
    apiPalsu.mockReturnValueOnce(lama.promise).mockResolvedValueOnce('hasil baru')

    const { result, rerender } = renderHook(({ q }) => useFetch<string>('/pendaftaran', { q }), {
      initialProps: { q: 'bu' },
    })
    rerender({ q: 'budi' })
    await waitFor(() => expect(result.current.data).toBe('hasil baru'))

    // Respons lama datang terlambat: tidak boleh menimpa.
    await act(async () => lama.selesai('hasil lama'))
    expect(result.current.data).toBe('hasil baru')
    // Request pertama dibatalkan lewat AbortController.
    const signalPertama = apiPalsu.mock.calls[0][1]!.signal!
    expect(signalPertama.aborted).toBe(true)
  })

  it('objek query baru dengan isi sama → tidak fetch ulang', async () => {
    apiPalsu.mockResolvedValue('ok')
    const { rerender } = renderHook(({ q }) => useFetch('/pendaftaran', { q }), { initialProps: { q: 'a' } })
    await waitFor(() => expect(apiPalsu).toHaveBeenCalledTimes(1))
    rerender({ q: 'a' })
    expect(apiPalsu).toHaveBeenCalledTimes(1)
  })

  it('error → error terisi dan isLoading false', async () => {
    apiPalsu.mockRejectedValueOnce(new ApiError(500, 'Server error'))
    const { result } = renderHook(() => useFetch('/pendaftaran'))
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.error?.message).toBe('Server error')
    expect(result.current.data).toBeNull()
  })

  it('reload() memanggil ulang dan menghapus error lama', async () => {
    apiPalsu.mockRejectedValueOnce(new ApiError(0, 'Tidak bisa terhubung ke server')).mockResolvedValueOnce('pulih')
    const { result } = renderHook(() => useFetch<string>('/pendaftaran'))
    await waitFor(() => expect(result.current.error).not.toBeNull())

    act(() => result.current.reload())
    await waitFor(() => expect(result.current.data).toBe('pulih'))
    expect(result.current.error).toBeNull()
    expect(apiPalsu).toHaveBeenCalledTimes(2)
  })
})
