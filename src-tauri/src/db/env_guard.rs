use std::path::{Path, PathBuf};

pub const DEV_VAULT_DIR: &str = "RavenStudio-Dev";
pub const PROD_VAULT_DIR: &str = "RavenStudio-Prod";
pub const LEGACY_PROD_VAULT_DIR: &str = "RavenVault";

/// Compile-time environment guard enforcing strict Dev vs. Prod storage isolation.
pub struct EnvironmentGuard;

impl EnvironmentGuard {
    pub fn is_dev() -> bool {
        cfg!(debug_assertions)
    }

    pub fn env_name() -> &'static str {
        if Self::is_dev() {
            "DEV"
        } else {
            "PROD"
        }
    }

    /// Resolves the vault directory under `base_dir` based on compile-time mode.
    /// In Production, prefers existing `RavenVault` directory so existing user manuscripts are never orphaned.
    pub fn resolve_vault_path(base_dir: &Path) -> PathBuf {
        Self::resolve_vault_path_for_mode(base_dir, Self::is_dev())
    }

    pub fn resolve_vault_path_for_mode(base_dir: &Path, is_dev: bool) -> PathBuf {
        if is_dev {
            base_dir.join(DEV_VAULT_DIR)
        } else if base_dir.join(LEGACY_PROD_VAULT_DIR).exists() {
            base_dir.join(LEGACY_PROD_VAULT_DIR)
        } else {
            base_dir.join(PROD_VAULT_DIR)
        }
    }

    /// Rejects any attempt in Dev mode to open Production or legacy Production paths.
    pub fn validate_vault_path(path: &Path) -> Result<(), String> {
        Self::validate_vault_path_for_mode(path, Self::is_dev())
    }

    pub fn validate_vault_path_for_mode(path: &Path, is_dev: bool) -> Result<(), String> {
        if !is_dev {
            return Ok(());
        }

        let normalized = path.to_string_lossy().to_lowercase();
        let prod_lower = PROD_VAULT_DIR.to_lowercase();
        let legacy_lower = LEGACY_PROD_VAULT_DIR.to_lowercase();

        for component in path.components() {
            let comp_str = component.as_os_str().to_string_lossy().to_lowercase();
            if comp_str == prod_lower || comp_str == legacy_lower {
                return Err(format!(
                    "SECURITY BLOCK: Dev build is strictly forbidden from accessing Production path '{}'",
                    path.display()
                ));
            }
        }

        if normalized.contains(&prod_lower) || normalized.contains(&legacy_lower) {
            return Err(format!(
                "SECURITY BLOCK: Dev build is strictly forbidden from accessing Production path '{}'",
                path.display()
            ));
        }

        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;

    #[test]
    fn test_resolve_vault_path_separates_dev_and_prod() {
        let base = PathBuf::from("C:\\Users\\Test\\Documents");
        let dev_path = EnvironmentGuard::resolve_vault_path_for_mode(&base, true);
        let prod_path = EnvironmentGuard::resolve_vault_path_for_mode(&base, false);

        assert_eq!(dev_path, base.join("RavenStudio-Dev"));
        assert_eq!(prod_path, base.join("RavenStudio-Prod"));
        assert_ne!(dev_path, prod_path);
    }

    #[test]
    fn test_dev_build_rejects_prod_and_legacy_paths() {
        let prod = PathBuf::from("C:\\Users\\Test\\Documents\\RavenStudio-Prod");
        let legacy = PathBuf::from("C:\\Users\\Test\\Documents\\RavenVault");
        let dev = PathBuf::from("C:\\Users\\Test\\Documents\\RavenStudio-Dev");

        let err_prod = EnvironmentGuard::validate_vault_path_for_mode(&prod, true);
        assert!(err_prod.is_err(), "Dev mode must reject RavenStudio-Prod");

        let err_legacy = EnvironmentGuard::validate_vault_path_for_mode(&legacy, true);
        assert!(err_legacy.is_err(), "Dev mode must reject legacy RavenVault");

        let ok_dev = EnvironmentGuard::validate_vault_path_for_mode(&dev, true);
        assert!(ok_dev.is_ok(), "Dev mode must allow RavenStudio-Dev");
    }

    #[test]
    fn test_resolve_vault_path_prefers_existing_raven_vault_in_prod() {
        let base = std::env::temp_dir().join(format!("raven_env_test_{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&base);
        std::fs::create_dir_all(base.join("RavenVault")).unwrap();
        std::fs::create_dir_all(base.join("RavenStudio-Prod")).unwrap();

        let prod_path = EnvironmentGuard::resolve_vault_path_for_mode(&base, false);
        assert_eq!(prod_path, base.join("RavenVault"));

        let dev_path = EnvironmentGuard::resolve_vault_path_for_mode(&base, true);
        assert_eq!(dev_path, base.join("RavenStudio-Dev"));

        let _ = std::fs::remove_dir_all(&base);
    }
}
