/**
 * 파일: src/components/Notice.jsx
 * 역할: 성공/실패 메시지를 보여주는 알림 띠입니다. 모든 페이지에서 같은 모양으로 메시지를 보여줍니다.
 *
 *   const [notice, setNotice] = useState(null);
 *   setNotice({ type: 'success', text: '입실했습니다.' });   // 초록색
 *   setNotice({ type: 'error', text: err.message });         // 빨간색
 *   <Notice notice={notice} onClose={() => setNotice(null)} />
 */

/**
 * @param {{ notice: { type: 'success'|'error', text: string } | null, onClose?: () => void }} props
 */
export default function Notice({ notice, onClose }) {
  if (!notice) return null;

  return (
    <div className={`notice notice--${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}>
      <span>{notice.text}</span>
      {onClose && (
        <button type="button" className="notice__close" onClick={onClose} aria-label="알림 닫기">
          ×
        </button>
      )}
    </div>
  );
}
