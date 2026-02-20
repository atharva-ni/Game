/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                cyber: {
                    black: '#0a0a0a',
                    dark: '#121212',
                    gray: '#1e1e1e',
                    primary: '#00ff41',
                    secondary: '#008f11',
                    accent: '#0d0221',
                    danger: '#ff0033'
                }
            },
            fontFamily: {
                mono: ['Fira Code', 'monospace'],
                sans: ['Inter', 'sans-serif']
            }
        },
    },
    plugins: [],
}
