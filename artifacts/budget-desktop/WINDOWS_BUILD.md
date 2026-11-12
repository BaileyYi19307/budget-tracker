# Windows installer build

The teammate installer's Squirrel.Windows maker must run on **Windows** (or GitHub Actions `windows-latest`).

## Local Windows (PowerShell)

```powershell
pnpm install
pnpm --filter @workspace/budget-planner exec -- env PORT=5173 BASE_PATH=/ pnpm run build
pnpm --filter @workspace/budget-desktop run make:win
```

Installer output (typical):

`artifacts/budget-desktop/out/make/squirrel.windows/x64/Budget Planner Setup.exe`

Also hand over:

`artifacts/budget-desktop/samples/Sample Project.budgetplan`

## GitHub Actions

Use workflow **Build Windows Desktop Installer** (manual `workflow_dispatch`). Download the artifact named `budget-planner-windows-installer`.
