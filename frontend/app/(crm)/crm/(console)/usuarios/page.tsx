"use client";

import { useEffect, useState } from "react";
import { cambiarRol, crearUsuario, getSession, loadStaff, type Session, type StaffUser } from "@/lib/mock/store";

function etiquetaRol(role: StaffUser["role"]) {
  if (role === "admin") return "Administrador";
  if (role === "cliente") return "Usuario";
  return "Usuario común";
}

export default function UsuariosPage() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [staff, setStaff] = useState<StaffUser[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<StaffUser["role"]>("cliente");
  const [roles, setRoles] = useState<Record<string, StaffUser["role"]>>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function apply(list: StaffUser[]) {
    setStaff(list);
    setRoles(Object.fromEntries(list.map((person) => [person.email, person.role])));
  }

  useEffect(() => {
    const current = getSession();
    setSession(current);
    if (current?.role !== "admin") return;
    void loadStaff().then(apply).catch(() => setStaff([]));
  }, []);

  if (session === undefined) return <p className="text-muted">Cargando…</p>;
  if (session?.role !== "admin") {
    return (
      <div>
        <h1 className="text-3xl font-extrabold">Usuarios</h1>
        <p className="mt-2 text-muted">Solo un administrador administra usuarios.</p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-3xl font-extrabold">Usuarios</h1>
      <p className="text-sm text-muted">
        Cree la cuenta de usuario para que entre al CRM y vea su perfil y su historial de contratos. El administrador y el
        usuario común ven el CRM del equipo.
      </p>
      <form
        className="mt-6 grid gap-3 border border-line bg-white p-5 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          setError("");
          setNotice("");
          void crearUsuario({ name, email, password, role })
            .then(() => loadStaff())
            .then((list) => {
              apply(list);
              setName("");
              setEmail("");
              setPassword("");
              setRole("cliente");
              setNotice("Usuario creado.");
            })
            .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "No se pudo crear el usuario."));
        }}
      >
        <label className="text-sm font-semibold">
          Nombre
          <input className="field mt-1" value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label className="text-sm font-semibold">
          Correo
          <input className="field mt-1" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label className="text-sm font-semibold">
          Contraseña
          <input className="field mt-1" type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>
        <label className="text-sm font-semibold">
          Rol
          <select className="field mt-1" value={role} onChange={(event) => setRole(event.target.value as StaffUser["role"])}>
            <option value="cliente">Usuario</option>
            <option value="ejecutivo">Usuario común</option>
            <option value="admin">Administrador</option>
          </select>
        </label>
        <div className="sm:col-span-2">
          <button className="btn-accent" type="submit">
            Crear usuario
          </button>
          {error ? <p className="mt-3 text-sm text-accent">{error}</p> : null}
          {notice ? <p className="mt-3 text-sm text-muted">{notice}</p> : null}
        </div>
      </form>
      <ul className="mt-6 divide-y divide-line border border-line bg-white">
        {staff.map((person) => {
          const propio = person.email === session.email;
          return (
            <li key={person.email} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
              <div>
                <p className="font-semibold">{person.name}</p>
                <p className="text-muted">{person.email}</p>
              </div>
              {propio ? (
                <p className="font-semibold">{etiquetaRol(person.role)}</p>
              ) : (
                <form
                  className="flex items-center gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    setError("");
                    setNotice("");
                    void cambiarRol(person.email, roles[person.email] ?? person.role)
                      .then(() => loadStaff())
                      .then((list) => {
                        apply(list);
                        setNotice("Rol actualizado.");
                      })
                      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "No se pudo cambiar el rol."));
                  }}
                >
                  <select
                    className="field"
                    value={roles[person.email] ?? person.role}
                    onChange={(event) =>
                      setRoles((current) => ({ ...current, [person.email]: event.target.value as StaffUser["role"] }))
                    }
                  >
                    <option value="cliente">Usuario</option>
                    <option value="ejecutivo">Usuario común</option>
                    <option value="admin">Administrador</option>
                  </select>
                  <button className="border border-navy px-3 py-2 text-xs font-bold" type="submit">
                    Guardar rol
                  </button>
                </form>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
