import { useColorScheme } from 'react-native';

const light = { bg: '#f4f5f7', card: '#ffffff', text: '#14171c', dim: '#5d6573', line: '#dde1e6', accent: '#d9822b', ok: '#2f9e57', bad: '#c94a3f', mono: '#20242b', monoBg: '#eef0f3' };
const dark: typeof light = { bg: '#0e1013', card: '#181b20', text: '#eceef1', dim: '#9aa3b0', line: '#2a2f37', accent: '#e8a33d', ok: '#4cc27a', bad: '#ec6b5e', mono: '#d7dbe1', monoBg: '#111317' };

export type Theme = typeof light;
export function useTheme(): Theme { return useColorScheme() === 'dark' ? dark : light; }
