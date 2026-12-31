import { useCallback, useMemo } from 'react'
import { useAuth } from './useAuth.js'
import { negocioApi } from '../services/profabApi.js'

export function useInventoryModules() {
  const { negocio, esAdminODueno, updateNegocioState } = useAuth()

  const modules = useMemo(
    () => ({
      catalogoStock: negocio ? negocio.moduloCatalogo !== false : true,
      equiposQr: negocio ? negocio.moduloEquiposQr !== false : true,
    }),
    [negocio],
  )

  const updateModule = useCallback(
    async (key, value) => {
      if (!negocio || !esAdminODueno) return
      const boolVal = Boolean(value)
      const fieldName = key === 'catalogoStock' ? 'moduloCatalogo' : 'moduloEquiposQr'

      const optimistic = { ...negocio, [fieldName]: boolVal }
      updateNegocioState(optimistic, true)

      try {
        const saved = await negocioApi.actualizar({ [fieldName]: boolVal })
        updateNegocioState(saved, true)
      } catch {
        // Revertir si falló la red
        updateNegocioState(negocio, true)
      }
    },
    [negocio, esAdminODueno, updateNegocioState],
  )

  return { modules, updateModule, canManageModules: esAdminODueno }
}
