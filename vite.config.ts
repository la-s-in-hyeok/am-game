import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  if (command === 'build' && (!env.VITE_SUPABASE_URL?.trim() || !env.VITE_SUPABASE_ANON_KEY?.trim())) {
    throw new Error('\n[임원 게임] .env 에 VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY 가 없어요.\n')
  }
  return {
    plugins: [react(), tailwindcss()],
    base: './',
  }
})
