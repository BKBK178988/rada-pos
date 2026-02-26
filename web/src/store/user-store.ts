import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface UserState {
  user: {
    id: string
    username: string
    email?: string | null
    firstName?: string | null
    lastName?: string | null
    displayName?: string | null
    avatarUrl?: string | null
  } | null
  
  staff: {
    id: string
    staffCode: string
    position?: string | null
    primaryBranchId?: string | null
  } | null
  
  business: {
    id: string
    businessCode: string
    name: string
    businessType: string
    currency: string
    language: string
    logoUrl?: string | null
    isVatRegistered: boolean
  } | null
  
  branch: {
    id: string
    branchCode: string
    name: string
  } | null
  
  terminal: {
    id: string
    terminalCode: string
    name?: string | null
  } | null
  
  shift: {
    id: string
    shiftNumber: number
    openedAt: string
    openingCash: number
  } | null
  
  roles: string[]
  permissions: string[]
  
  accessToken: string | null
  refreshToken: string | null
  
  isAuthenticated: boolean
  isLoading: boolean
}

interface UserActions {
  login: (data: {
    user: UserState['user']
    staff?: UserState['staff']
    business?: UserState['business']
    branch?: UserState['branch']
    roles: string[]
    permissions: string[]
    accessToken: string
    refreshToken: string
  }) => void
  
  logout: () => void
  
  setTerminal: (terminal: UserState['terminal']) => void
  
  setBranch: (branch: UserState['branch']) => void
  
  openShift: (shift: UserState['shift']) => void
  
  closeShift: () => void
  
  updateUser: (user: Partial<NonNullable<UserState['user']>>) => void
  
  updateTokens: (accessToken: string, refreshToken: string) => void
  
  setLoading: (loading: boolean) => void
  
  hasPermission: (permission: string) => boolean
  
  hasRole: (role: string) => boolean
}

const initialState: UserState = {
  user: null,
  staff: null,
  business: null,
  branch: null,
  terminal: null,
  shift: null,
  roles: [],
  permissions: [],
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoading: true,
}

export const useUserStore = create<UserState & UserActions>()(
  persist(
    (set, get) => ({
      ...initialState,
      
      login: (data) => {
        set({
          user: data.user,
          staff: data.staff || null,
          business: data.business || null,
          branch: data.branch || null,
          roles: data.roles,
          permissions: data.permissions,
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          isAuthenticated: true,
          isLoading: false,
        })
      },
      
      logout: () => {
        set({
          ...initialState,
          isLoading: false,
        })
      },
      
      setTerminal: (terminal) => set({ terminal }),
      
      setBranch: (branch) => set({ branch }),
      
      openShift: (shift) => set({ shift }),
      
      closeShift: () => set({ shift: null }),
      
      updateUser: (updates) => {
        const currentUser = get().user
        if (currentUser) {
          set({ user: { ...currentUser, ...updates } })
        }
      },
      
      updateTokens: (accessToken, refreshToken) => {
        set({ accessToken, refreshToken })
      },
      
      setLoading: (isLoading) => set({ isLoading }),
      
      hasPermission: (permission) => {
        const { permissions, roles } = get()
        // Admin has all permissions
        if (roles.includes('ADMIN') || roles.includes('SUPER_ADMIN') || roles.includes('admin')) {
          return true
        }
        return permissions.includes(permission)
      },
      
      hasRole: (role) => {
        return get().roles.includes(role)
      },
    }),
    {
      name: 'rada-pos-user',
      partialize: (state) => ({
        user: state.user,
        staff: state.staff,
        business: state.business,
        branch: state.branch,
        terminal: state.terminal,
        shift: state.shift,
        roles: state.roles,
        permissions: state.permissions,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        // Set isLoading to false after hydration
        if (state) {
          state.isLoading = false
        }
      },
    }
  )
)
