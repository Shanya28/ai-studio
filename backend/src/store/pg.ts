import pg from "pg";
import type { Store, User } from "./index.js";
import type { Project } from "../ai/orchestrator.js";

export function pgStore(connectionString: string): Store {
  const pool = new pg.Pool({ connectionString, max: 10 });
  const toUser = (r: any): User => ({ id: r.id, email: r.email, passwordHash: r.password_hash, name: r.name, prefs: r.prefs, createdAt: r.created_at.toISOString() });
  return {
    async createUser(u) {
      const { rows } = await pool.query(
        `insert into users (email, password_hash, name, prefs) values ($1,$2,$3,$4) returning *`,
        [u.email.toLowerCase(), u.passwordHash, u.name, u.prefs]
      );
      return toUser(rows[0]);
    },
    async findUserByEmail(email) {
      const { rows } = await pool.query(`select * from users where email=$1`, [email.toLowerCase()]);
      return rows[0] ? toUser(rows[0]) : null;
    },
    async findUserById(id) {
      const { rows } = await pool.query(`select * from users where id=$1`, [id]);
      return rows[0] ? toUser(rows[0]) : null;
    },
    async updatePrefs(id, prefs) {
      await pool.query(`update users set prefs=$2 where id=$1`, [id, prefs]);
    },
    async saveProject(p) {
      await pool.query(
        `insert into projects (id, user_id, studio, title, link, data, updated_at)
         values ($1,$2,$3,$4,$5,$6, now())
         on conflict (id) do update set title=excluded.title, link=excluded.link, data=excluded.data, updated_at=now()`,
        [p.id, p.userId, p.studio, p.title, p.link, p]
      );
      return p;
    },
    async listProjects(userId) {
      const { rows } = await pool.query(`select data from projects where user_id=$1 order by updated_at desc limit 100`, [userId]);
      return rows.map((r) => r.data as Project);
    },
    async getProject(id, userId) {
      const { rows } = await pool.query(
        userId ? `select data from projects where id=$1 and user_id=$2` : `select data from projects where id=$1`,
        userId ? [id, userId] : [id]
      );
      return rows[0]?.data ?? null;
    },
    async getProjectByLink(link) {
      const { rows } = await pool.query(`select data from projects where link=$1`, [link]);
      return rows[0]?.data ?? null;
    },
    async deleteProject(id, userId) {
      const { rowCount } = await pool.query(`delete from projects where id=$1 and user_id=$2`, [id, userId]);
      return (rowCount ?? 0) > 0;
    },
  };
}
