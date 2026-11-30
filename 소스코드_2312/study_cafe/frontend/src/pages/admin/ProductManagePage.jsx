/**
 * 파일: src/pages/admin/ProductManagePage.jsx
 * 역할: [관리자] 시간권 상품(products) 추가 / 수정 / 삭제 화면입니다.
 *
 *  - 위쪽 폼: 새 상품 추가, 또는 표에서 "수정"을 누른 상품 수정
 *  - 아래 표: 전체 상품 목록
 *  - 이미 판매된 상품은 삭제할 수 없습니다. (user_passes 의 FK RESTRICT)
 *  - 상품을 수정해도 이미 판매된 시간권의 남은 시간은 바뀌지 않습니다.
 */
import { useCallback, useEffect, useState } from 'react';
import * as adminApi from '../../api/adminApi.js';
import Notice from '../../components/Notice.jsx';
import { formatMinutes, formatPrice } from '../../utils/format.js';

const EMPTY_FORM = { name: '', provide_minutes: '', price: '' };

/**
 * 시간권 상품 관리 페이지
 */
export default function ProductManagePage() {
  const [products, setProducts] = useState([]);
  const [editingId, setEditingId] = useState(null); // null 이면 "새 상품" 모드
  const [form, setForm] = useState(EMPTY_FORM);
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);

  /** 상품 목록을 불러옵니다. */
  const loadProducts = useCallback(async () => {
    try {
      setProducts(await adminApi.getProducts());
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  /**
   * 입력칸 변경 처리
   * @param {React.ChangeEvent<HTMLInputElement>} event
   */
  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  /**
   * 표의 "수정" 버튼: 폼에 상품 정보를 채우고 수정 모드로 바꿉니다.
   * @param {object} product
   */
  function startEdit(product) {
    setEditingId(product.product_id);
    setForm({ name: product.name, provide_minutes: product.provide_minutes, price: product.price });
  }

  /** 수정 취소 → 새 상품 모드 */
  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  /**
   * 저장: 수정 모드면 PUT, 아니면 POST
   * @param {React.FormEvent} event
   */
  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setNotice(null);
    const payload = {
      name: form.name.trim(),
      provide_minutes: Number(form.provide_minutes),
      price: Number(form.price),
    };
    try {
      if (editingId) {
        await adminApi.updateProduct(editingId, payload);
        setNotice({ type: 'success', text: `'${payload.name}' 상품을 저장했습니다.` });
      } else {
        await adminApi.createProduct(payload);
        setNotice({ type: 'success', text: `'${payload.name}' 상품을 추가했습니다.` });
      }
      cancelEdit();
      await loadProducts();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  /**
   * 삭제: 확인 창 → 삭제 API → 목록 새로고침
   * @param {object} product
   */
  async function handleDelete(product) {
    if (!window.confirm(`'${product.name}' 상품을 삭제할까요?`)) return;
    try {
      const result = await adminApi.deleteProduct(product.product_id);
      setNotice({ type: 'success', text: result.message });
      if (editingId === product.product_id) cancelEdit();
      await loadProducts();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  }

  const previewMinutes = Number(form.provide_minutes);

  return (
    <div className="page">
      <div className="page-head">
        <h1>시간권 상품</h1>
        <p>회원이 구매할 수 있는 시간권을 관리합니다. 제공 시간은 분 단위로 입력합니다.</p>
      </div>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      <section className="panel">
        <h2 className="panel__title">{editingId ? '상품 수정' : '새 상품 추가'}</h2>
        <form className="form form--inline" onSubmit={handleSubmit}>
          <label className="field">
            <span className="field__label">상품 이름</span>
            <input className="input" name="name" value={form.name} onChange={handleChange} maxLength={100} placeholder="예: 4시간권" required />
          </label>
          <label className="field">
            <span className="field__label">제공 시간(분)</span>
            <input className="input" type="number" name="provide_minutes" value={form.provide_minutes} onChange={handleChange} min={1} required />
            <span className="field__hint">{previewMinutes > 0 ? `= ${formatMinutes(previewMinutes)}` : '1 이상'}</span>
          </label>
          <label className="field">
            <span className="field__label">가격(원)</span>
            <input className="input" type="number" name="price" value={form.price} onChange={handleChange} min={0} required />
            <span className="field__hint">0 이상</span>
          </label>
          <div className="button-row">
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {editingId ? '저장' : '상품 추가'}
            </button>
            {editingId && (
              <button type="button" className="btn btn--ghost" onClick={cancelEdit}>
                취소
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="section">
        <h2 className="section__title">상품 목록</h2>
        {products.length === 0 ? (
          <p className="empty-text">등록된 상품이 없습니다.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th className="num">ID</th>
                  <th>상품 이름</th>
                  <th className="num">제공 시간</th>
                  <th className="num">가격</th>
                  <th aria-label="관리" />
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.product_id} className={editingId === product.product_id ? 'is-editing' : ''}>
                    <td className="num muted">{product.product_id}</td>
                    <td className="strong">{product.name}</td>
                    <td className="num">
                      {formatMinutes(product.provide_minutes)} <span className="muted small">({product.provide_minutes}분)</span>
                    </td>
                    <td className="num">{formatPrice(product.price)}</td>
                    <td className="actions">
                      <button type="button" className="btn btn--ghost btn--sm" onClick={() => startEdit(product)}>
                        수정
                      </button>
                      <button type="button" className="btn btn--danger-outline btn--sm" onClick={() => handleDelete(product)}>
                        삭제
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
