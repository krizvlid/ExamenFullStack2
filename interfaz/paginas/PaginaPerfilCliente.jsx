import { useMemo, useState } from "react";
import { Link, Navigate, NavLink, useLocation, useNavigate } from "react-router-dom";
import "../componentes/administracion/administracion.css";
import { formatPrice, listRecords, useStoreData } from "../datos/DatosTienda.js";
import { useAuth } from "../autenticacion/ContextoAutenticacion.jsx";
import PerfumeArtwork from "../componentes/escaparate/IlustracionPerfume.jsx";

export default function CustomerProfilePage() {
  const { loading, error: dataError } = useStoreData(["ordenes"]);
  const { session, user, signOut } = useAuth();
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const email = user?.correo || "";
  const activeView = pathname.endsWith("/datos") ? "datos" : pathname.endsWith("/compras") ? "compras" : "dashboard";
  const orders = useMemo(() => {
    return [...listRecords("ordenes")].reverse();
  }, [user, loading]);
  const totalSpent = orders.reduce((total, order) => total + Number(order.total || 0), 0);

  if (!session) return <Navigate to="/tienda/login" replace />;
  if (user?.rol !== "CLIENTE") return <Navigate to="/" replace />;

  async function handleSignOut() {
    try {
      await signOut();
      navigate("/tienda/login", { replace: true });
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : "No se pudo cerrar la sesión en el servidor.");
    }
  }

  const pageContent = activeView === "datos"
    ? <>
      <div className="admin-page-heading"><div><h1>Mi perfil</h1><p>Datos de la cuenta autenticada.</p></div></div>
      <section className="admin-card">
        <dl className="row mb-0">
          <dt className="col-sm-3">Nombre</dt><dd className="col-sm-9">{user.nombre}</dd>
          <dt className="col-sm-3">Correo</dt><dd className="col-sm-9">{email}</dd>
          <dt className="col-sm-3">Teléfono</dt><dd className="col-sm-9">{user.telefono || "No registrado"}</dd>
          <dt className="col-sm-3">Rol</dt><dd className="col-sm-9">{user.rol}</dd>
        </dl>
      </section>
    </>
    : activeView === "compras"
      ? <>
        <div className="admin-page-heading"><div><h1>Mis compras</h1><p>Historial de pedidos asociados a tu cuenta.</p></div></div>
        <section className="admin-card">
          {dataError && <div className="alert alert-danger" role="alert">{dataError}</div>}
          {loading ? <div className="admin-empty">Cargando tus boletas…</div> : orders.length === 0 ? <div className="admin-empty">Aún no tienes compras registradas.</div> : (
            <div className="customer-profile__table-wrap">
              <table className="table admin-table">
                <thead><tr><th>N° pedido</th><th>Productos</th><th>Dirección</th><th>Total</th><th>Estado</th></tr></thead>
                <tbody>{orders.map((order) => (
                  <tr key={order.id}>
                    <td><strong>#{order.numero || order.id}</strong><div className="small text-secondary">{order.creadoEn ? new Date(order.creadoEn).toLocaleDateString("es-CL") : ""}</div></td>
                    <td><div className="customer-profile__products">{(order.items || []).map((item, index) => (
                      <div className="customer-profile__product" key={`${item.id}-${index}`}>
                        <PerfumeArtwork name={item.name || item.nombre} variant={item.id} />
                        <span>{item.name || item.nombre}<small>Cant: {item.quantity || item.cantidad || 1}</small></span>
                      </div>
                    ))}</div></td>
                    <td>No registrada</td>
                    <td>{formatPrice(Number(order.total || 0))}</td>
                    <td><span className="admin-status">{String(order.estado || "Pendiente").replace(/_/g, " ")}</span></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </section>
      </>
      : <>
        <div className="admin-page-heading"><div><h1>Resumen</h1><p>Resumen de tu cuenta y actividad.</p></div></div>
        <div className="row g-3">
          <div className="col-6 col-xl-4"><div className="admin-stat"><span>Compras realizadas</span><strong>{orders.length}</strong></div></div>
          <div className="col-6 col-xl-4"><div className="admin-stat"><span>Total de compras</span><strong>{formatPrice(totalSpent)}</strong></div></div>
          <div className="col-12 col-xl-4"><div className="admin-stat"><span>Cuenta</span><strong className="customer-dashboard__account">{email}</strong></div></div>
        </div>
      </>;

  return <div className="admin-shell">
    <aside className="admin-sidebar">
      <Link className="admin-brand" to="/">
        <span className="admin-brand__mark">S</span>
        <span>CASA NÉROLI<small>Mi cuenta</small></span>
      </Link>
      <nav className="admin-nav" aria-label="Mi cuenta">
        <NavLink className={({ isActive }) => `admin-nav__link${isActive ? " is-active" : ""}`} to="/tienda/perfil" end><span aria-hidden="true">⌂</span>Resumen</NavLink>
        <NavLink className={({ isActive }) => `admin-nav__link${isActive ? " is-active" : ""}`} to="/tienda/perfil/datos"><span aria-hidden="true">◎</span>Mi perfil</NavLink>
        <NavLink className={({ isActive }) => `admin-nav__link${isActive ? " is-active" : ""}`} to="/tienda/perfil/compras"><span aria-hidden="true">▤</span>Mis compras</NavLink>
        <Link className="admin-nav__link" to="/carrito"><span aria-hidden="true">◇</span>Mi cesta</Link>
      </nav>
      <button className="admin-signout" type="button" onClick={handleSignOut}>↩ Cerrar sesión</button>
    </aside>
    <div className="admin-workspace">
      <header className="admin-topbar">
        <div><span className="admin-topbar__eyebrow">Mi cuenta</span><strong>Hola, {user.nombre || "Usuario"}</strong></div>
        <Link className="btn btn-outline-dark btn-sm" to="/">Ver tienda</Link>
      </header>
      <main className="admin-content customer-dashboard">{pageContent}</main>
    </div>
  </div>;
}
