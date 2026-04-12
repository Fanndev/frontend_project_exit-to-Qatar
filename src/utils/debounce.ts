export default function debounce<T extends (...args: any[]) => void>(
  func: T,
  delay: number,
) {
  let timeoutId: ReturnType<typeof setTimeout>;

  return function (this: any, ...args: Parameters<T>) {
    // Bersihkan timer sebelumnya jika ada aksi baru
    clearTimeout(timeoutId);

    // Mulai timer baru
    timeoutId = setTimeout(() => {
      func.apply(this, args);
    }, delay);
  };
}
