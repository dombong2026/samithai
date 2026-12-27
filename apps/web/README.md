# Web application — independent runtime

The Laravel web application remains at the repository root for compatibility with the existing aaPanel/cPanel installation, routes, installer and release scripts.

- Code: ../../app, ../../resources, ../../routes, ../../config, ../../database, ../../public
- Dependencies: root composer.json/composer.lock and package.json/package-lock.json
- Deployable: existing web release ZIP. The packaging workflow excludes the entire apps/ directory.
- Inference: hosted Ollama on a private server, through the authenticated Laravel API; not the desktop apps.
- Database and accounts: existing web database, separate from desktop user data.

Run the web setup from the repository root, following INSTALLATION.md and docs/ai-v2/DEVELOPMENT.md. No Electron, native desktop installation, desktop data, or desktop process is needed on the web host.
