export const MATERIAL_REQUEST_STATUSES = [
    'pending',
    'approved',
    'rejected',
    'fulfilled',
] as const

export const MATERIAL_REQUEST_PRIORITIES = [
    'low',
    'medium',
    'high',
    'urgent',
] as const

export const MATERIAL_REQUEST_STATUS_LABELS: Record<
    MaterialRequestStatus,
    string
> = {
    pending: 'Pending approval',
    approved: 'Approved',
    rejected: 'Rejected',
    fulfilled: 'Fulfilled',
}

export const MATERIAL_REQUEST_PRIORITY_LABELS: Record<
    MaterialRequestPriority,
    string
> = {
    low: 'Low',
    medium: 'Medium',
    high: 'High',
    urgent: 'Urgent',
}

export const MATERIAL_REQUEST_STATUS_TRANSITIONS: Record<
    MaterialRequestStatus,
    MaterialRequestStatus[]
> = {
    pending: ['approved', 'rejected'],
    approved: ['fulfilled'],
    rejected: [],
    fulfilled: [],
}

export type MaterialRequestStatus =
    (typeof MATERIAL_REQUEST_STATUSES)[number]
export type MaterialRequestPriority =
    (typeof MATERIAL_REQUEST_PRIORITIES)[number]

export interface MaterialRequest {
    id: string
    project_id: string | null
    material_name: string
    quantity: number
    unit: string | null
    status: MaterialRequestStatus
    priority: MaterialRequestPriority
    requested_by: string
    requested_at: string
    notes: string | null
    company_id: string
}

export interface UpsertMaterialRequestInput {
    id?: string
    project_id?: string | null
    material_name: string
    quantity: number
    unit: string
    status: MaterialRequestStatus
    priority: MaterialRequestPriority
    requested_by: string
    notes?: string | null
    company_id: string
}
