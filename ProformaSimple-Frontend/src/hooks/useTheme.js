import { useContext } from 'react'
import { ThemeContext } from '../context/themeContextInstance.js'

export function useTheme() {
  return useContext(ThemeContext)
}
