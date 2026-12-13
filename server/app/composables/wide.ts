/** True on a desktop-width window (the sidebar layout), updated as the window resizes. */
export function useWide() {
  const wide = useState('wide', () =>
    import.meta.client ? matchMedia('(min-width: 960px)').matches : true,
  );
  if (import.meta.client) {
    onMounted(() => {
      const q = matchMedia('(min-width: 960px)');
      const on = () => (wide.value = q.matches);
      q.addEventListener('change', on);
      onBeforeUnmount(() => q.removeEventListener('change', on));
    });
  }
  return wide;
}
