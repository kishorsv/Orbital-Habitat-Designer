export function showToast(message: string, type: 'success' | 'info' | 'warning' = 'success') {
  let toastContainer = document.getElementById('aerospace-toast-container');
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.id = 'aerospace-toast-container';
    toastContainer.style.cssText = `
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 10px;
      pointer-events: none;
    `;
    document.body.appendChild(toastContainer);
  }

  const toast = document.createElement('div');
  const borderCol = type === 'success' ? '#35D69A' : type === 'warning' ? '#FFAA42' : '#20DDF5';
  const icon = type === 'success' ? '✓' : type === 'warning' ? '⚠' : 'ℹ';

  toast.style.cssText = `
    padding: 12px 20px;
    background: rgba(9, 22, 43, 0.95);
    border: 1px solid ${borderCol};
    box-shadow: 0 8px 32px rgba(0,0,0,0.8), 0 0 16px ${borderCol}40;
    border-radius: 10px;
    color: #F5F8FF;
    font-size: 13px;
    font-weight: 600;
    display: flex;
    align-items: center;
    gap: 10px;
    backdrop-filter: blur(12px);
    pointer-events: auto;
    transform: translateY(20px);
    opacity: 0;
    transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  `;

  toast.innerHTML = `
    <span style="color: ${borderCol}; font-weight: bold; font-size: 15px;">${icon}</span>
    <span>${message}</span>
  `;

  toastContainer.appendChild(toast);

  // Animate in
  requestAnimationFrame(() => {
    toast.style.transform = 'translateY(0)';
    toast.style.opacity = '1';
  });

  // Remove after 3.2 seconds
  setTimeout(() => {
    toast.style.transform = 'translateY(10px)';
    toast.style.opacity = '0';
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3200);
}
