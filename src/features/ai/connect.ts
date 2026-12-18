import * as Clipboard from 'expo-clipboard';
import { Linking } from 'react-native';

import { showToast } from '@/components/toast';
import { API_URL } from '@/lib/config';

/** The AI connector's address: what Claude, ChatGPT and other MCP apps connect to. */
export const MCP_URL = `${API_URL}/mcp`;

/** Opens Claude with Sober Spend filled in. */
export function addToClaude() {
  void Linking.openURL(`${API_URL}/claude`);
}

/** ChatGPT can't be prefilled: copy the address, then open its connectors page. */
export async function addToChatGpt() {
  await Clipboard.setStringAsync(MCP_URL);
  showToast('Address copied: paste it in ChatGPT');
  void Linking.openURL(`${API_URL}/chatgpt`);
}

/** For any other app that speaks MCP. */
export async function copyConnectorAddress() {
  await Clipboard.setStringAsync(MCP_URL);
  showToast('Address copied');
}
