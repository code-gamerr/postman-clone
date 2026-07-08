import { IsArray, IsNumber, IsObject, IsOptional, IsString } from "class-validator";

export class KeyValueDto {
  @IsString()
  key!: string;

  @IsString()
  value!: string;

  @IsOptional()
  enabled?: boolean;
}

export class AuthDto {
  @IsString()
  type!: string;

  @IsOptional()
  @IsString()
  token?: string;

  @IsOptional()
  @IsString()
  username?: string;

  @IsOptional()
  @IsString()
  password?: string;
}

export class ExecuteDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsString()
  method!: string;

  @IsString()
  url!: string;

  @IsOptional()
  @IsArray()
  headers?: KeyValueDto[];

  @IsOptional()
  @IsArray()
  query_params?: KeyValueDto[];

  @IsOptional()
  @IsString()
  body_type?: string;

  @IsOptional()
  @IsString()
  body?: string;

  @IsOptional()
  auth?: AuthDto;

  @IsOptional()
  @IsString()
  pre_script?: string;

  @IsOptional()
  @IsString()
  test_script?: string;

  @IsOptional()
  @IsObject()
  variables?: Record<string, string>;

  @IsOptional()
  @IsNumber()
  timeout_ms?: number;
}
