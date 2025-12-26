import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type {
    MaterialRequest,
    MaterialRequestStatus,
    UpsertMaterialRequestInput,
} from '@/types/material-request'
import { useAuth } from '@/providers/auth-provider'

export type StatusFilter = MaterialRequestStatus | 'all'

export function useCompanyContext() {
    const { session, user } = useAuth()
    const companyId = session?.user.user_metadata?.company_id as string | undefined
    return { companyId, userId: user?.id }
}

const materialRequestsQueryKey = (companyId?: string, status?: StatusFilter) => [
    'material-requests',
    companyId ?? 'no-company',
    status ?? 'all',
]

export function useMaterialRequests(status: StatusFilter) {
    const { companyId } = useCompanyContext()

    return useQuery<MaterialRequest[]>({
        enabled: Boolean(companyId),
        queryKey: materialRequestsQueryKey(companyId, status),
        queryFn: async () => {
            if (!companyId) {
                return []
            }
            let query = supabase
                .from('material_requests')
                .select('*')
                .eq('company_id', companyId)
                .order('requested_at', { ascending: false })

            if (status !== 'all') {
                query = query.eq('status', status)
            }

            const { data, error } = await query
            if (error) {
                throw error
            }
            return data as MaterialRequest[]
        },
    })
}

export function useUpsertMaterialRequest() {
    const { companyId, userId } = useCompanyContext()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async (payload: Omit<UpsertMaterialRequestInput, 'company_id' | 'requested_by'>) => {
            if (!companyId || !userId) {
                throw new Error('Missing company or user context')
            }

            const { data, error } = await supabase
                .from('material_requests')
                .upsert(
                    {
                        ...payload,
                        company_id: companyId,
                        requested_by: userId,
                    },
                    { onConflict: 'id' },
                )
                .select()
                .single()

            if (error) {
                throw error
            }
            return data as MaterialRequest
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['material-requests'] })
        },
    })
}

export function useUpdateMaterialRequestStatus() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async ({ id, status }: { id: string; status: MaterialRequestStatus }) => {
            const { data, error } = await supabase
                .from('material_requests')
                .update({ status })
                .eq('id', id)
                .select()
                .single()
            if (error) {
                throw error
            }
            return data as MaterialRequest
        },
        onMutate: async ({ id, status }) => {
            await queryClient.cancelQueries({ queryKey: ['material-requests'] })
            const previous = queryClient.getQueriesData<MaterialRequest[]>({ queryKey: ['material-requests'] })

            previous.forEach(([key, data]) => {
                if (!Array.isArray(data)) return
                queryClient.setQueryData(key, data.map((item) => (item.id === id ? { ...item, status } : item)))
            })

            return { previous }
        },
        onError: (_error, _variables, context) => {
            context?.previous?.forEach(([key, data]) => {
                queryClient.setQueryData(key, data)
            })
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['material-requests'] })
        },
    })
}
