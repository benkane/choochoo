import * as React from "react";
import { useCallback } from "react";
import { BarbadosVariantConfig } from "../../api/variant_config";
import { VariantConfigProps } from "../view_settings";
import { CheckboxProps, FormCheckbox } from "semantic-ui-react";

export function BarbadosVariantEditor({
  config: untypedConfig,
  setConfig,
  isPending,
  errors,
}: VariantConfigProps) {
  const config = untypedConfig as BarbadosVariantConfig;

  const setConfigInternal = useCallback(
    (event: React.FormEvent<HTMLInputElement>, data: CheckboxProps) => {
      setConfig({ ...config, easyVariant: !!data.checked });
    },
    [setConfig, config],
  );

  return (
    <FormCheckbox
      toggle
      label="Easy Variant (2 cubes per city instead of 1)"
      checked={config.easyVariant}
      disabled={isPending}
      onChange={setConfigInternal}
      error={errors?.["variant.easyVariant"]}
    />
  );
}