# V.Imperial Estates Staff Portal

Login, sign in and sign out with location, payslips, and admin-only user creation.
Built with HTML, CSS and JavaScript, with Supabase as the database and login.

## Folders

| Path | Contents |
|---|---|
| `/portal/` | Portal pages, styles and scripts |
| `/portal/js/config.js` | Supabase project URL and publishable key |
| `/portal/css/theme.css` | Colours and fonts |
| `/employees/` | Blank templates only |
| `/supabase/migrations/` | Database scripts: run `001_schema.sql`, then `002_ceo_role.sql`, once each |
| `/supabase/functions/admin-users/` | Function that lets the admin manage users |

## Roles

| Role | Own attendance and payslips | Sees everyone's | Prepares payslips | Manages users |
|---|---|---|---|---|
| Employee | Yes | No | No | No |
| Accountant | Yes | Yes | Yes, except their own | No |
| CEO | Yes | Yes | No | No |
| Admin | Yes | Yes | Yes | Yes |

## Rules

- Never commit a secret key (`sb_secret_...`) or a `service_role` key.
- Never commit real employee, salary or payslip data. It belongs in Supabase.
- Keep public sign-up turned off in Supabase.
- Use "Remember me" only on your own device.
