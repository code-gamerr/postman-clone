import { Body, Controller, Post } from "@nestjs/common";
import { Type } from "class-transformer";
import { IsArray, IsNumber, IsObject, IsOptional, IsString, ValidateNested } from "class-validator";
import { CollectionRunnerService } from "./collection-runner.service";
import { ExecuteDto } from "./runner.dto";

class CollectionRunDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ExecuteDto)
  requests!: ExecuteDto[];

  @IsOptional()
  @IsNumber()
  iterations?: number;

  @IsOptional()
  @IsNumber()
  delay_ms?: number;

  @IsOptional()
  @IsObject()
  variables?: Record<string, string>;

  @IsOptional()
  @IsString()
  collection_name?: string;
}

@Controller("collections")
export class CollectionRunnerController {
  constructor(private readonly runner: CollectionRunnerService) {}

  @Post("run")
  run(@Body() dto: CollectionRunDto) {
    return this.runner.runCollection(dto);
  }
}
