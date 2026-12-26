import { SegmentControl } from "@nocoo/basalt";
import { useState } from "react";
import {
  environment,
  localFrontend,
  selectEnvironment,
} from "./environment.ts";

export function EnvironmentSwitch() {
  const [error, setError] = useState("");
  if (!localFrontend) return null;
  return (
    <>
      <SegmentControl
        aria-label="环境"
        value={environment}
        options={[
          { value: "local", label: "Local" },
          { value: "prod", label: "Prod" },
        ]}
        onValueChange={(value) => {
          try {
            selectEnvironment(value);
          } catch {
            setError("无法保存环境选择，请允许会话存储后重试。");
          }
        }}
      />
      {error && (
        <span role="alert" className="text-basalt-sm text-basalt-danger">
          {error}
        </span>
      )}
    </>
  );
}
