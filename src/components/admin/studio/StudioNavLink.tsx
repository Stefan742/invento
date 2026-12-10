import { Link } from '@payloadcms/ui'

/** "Instagram studio" in the admin sidebar, after the collections and globals. */
export function StudioNavLink() {
  return (
    <div style={{ marginTop: '1rem' }}>
      <Link href="/admin/studio" className="nav__link" style={{ display: 'block', padding: '0.25rem 0', fontWeight: 600 }}>
        📸 Instagram studio
      </Link>
    </div>
  )
}
