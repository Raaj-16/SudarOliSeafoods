interface Hyperdrive {
  readonly connectionString: string;
}

interface CloudflareEnv {
  HYPERDRIVE: Hyperdrive;
}
