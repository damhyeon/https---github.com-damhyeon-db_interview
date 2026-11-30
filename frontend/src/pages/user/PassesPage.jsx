/**
 * 파일: src/pages/user/PassesPage.jsx
 * 역할: [회원] 시간권 화면. 위쪽은 상품(products) 목록과 구매 버튼, 아래쪽은 내가 보유한 시간권(user_passes) 목록입니다.
 *       ※ 실제 결제는 없고, 구매 버튼을 누르면 바로 시간권이 발급됩니다.
 */
import { useCallback, useEffect, useState } from 'react';
import * as userApi from '../../api/userApi.js';
import Notice from '../../components/Notice.jsx';
import { formatDateTime, formatMinutes, formatPrice } from '../../utils/format.js';

/**
 * 보유 시간권의 상태 글자를 정합니다.
 * @param {{ is_in_use: number, remaining_minutes: number }} pass
 */
function getPassStatus(pass) {
  if (pass.is_in_use) return { label: '사용 중', className: 'badge--lamp' };
  if (pass.remaining_minutes > 0) return { label: '사용 가능', className: 'badge--green' };
  return { label: '소진', className: 'badge--muted' };
}

/**
 * 시간권 페이지
 */
export default function PassesPage() {
  const [products, setProducts] = useState([]);
  const [passes, setPasses] = useState([]);
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [buyingId, setBuyingId] = useState(null); // 구매 요청 중인 product_id

  /**
   * 상품 목록과 내 시간권 목록을 불러옵니다.
   */
  const loadData = useCallback(async () => {
    try {
      const [productList, passList] = await Promise.all([userApi.getProducts(), userApi.getMyPasses()]);
      setProducts(productList);
      setPasses(passList);
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  /**
   * 구매 버튼 처리: 확인 창 → 구매 API → 내 시간권 목록 새로고침
   * @param {object} product
   */
  async function handleBuy(product) {
    if (!window.confirm(`${product.name}(${formatMinutes(product.provide_minutes)})을 ${formatPrice(product.price)}에 구매할까요?`)) return;
    setBuyingId(product.product_id);
    try {
      const result = await userApi.purchasePass(product.product_id);
      setNotice({ type: 'success', text: result.message });
      await loadData();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setBuyingId(null);
    }
  }

  if (loading) return <p className="muted">시간권 정보를 불러오는 중…</p>;

  return (
    <div className="page">
      <div className="page-head">
        <h1>시간권</h1>
        <p>시간권을 구매하면 이용한 시간만큼 남은 시간에서 차감됩니다.</p>
      </div>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      <section className="section">
        <h2 className="section__title">구매할 수 있는 시간권</h2>
        {products.length === 0 ? (
          <p className="empty-text">판매 중인 시간권이 없습니다.</p>
        ) : (
          <ul className="product-list">
            {products.map((product) => (
              <li key={product.product_id} className="product">
                <p className="product__name">{product.name}</p>
                <p className="product__time">{formatMinutes(product.provide_minutes)}</p>
                <p className="product__price">
                  {formatPrice(product.price)}
                  <span className="muted small"> · 시간당 {formatPrice(Math.round(product.price / (product.provide_minutes / 60)))}</span>
                </p>
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  disabled={buyingId !== null}
                  onClick={() => handleBuy(product)}
                >
                  {buyingId === product.product_id ? '구매 중…' : '구매하기'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="section">
        <h2 className="section__title">내 시간권</h2>
        {passes.length === 0 ? (
          <p className="empty-text">아직 보유한 시간권이 없습니다. 위에서 시간권을 구매해 보세요.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>시간권</th>
                  <th className="num">제공 시간</th>
                  <th className="num">남은 시간</th>
                  <th>구매 일시</th>
                  <th>상태</th>
                </tr>
              </thead>
              <tbody>
                {passes.map((pass) => {
                  const status = getPassStatus(pass);
                  return (
                    <tr key={pass.user_pass_id}>
                      <td>{pass.product_name}</td>
                      <td className="num">{formatMinutes(pass.provide_minutes)}</td>
                      <td className="num strong">{formatMinutes(pass.remaining_minutes)}</td>
                      <td>{formatDateTime(pass.created_at)}</td>
                      <td>
                        <span className={`badge ${status.className}`}>{status.label}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
