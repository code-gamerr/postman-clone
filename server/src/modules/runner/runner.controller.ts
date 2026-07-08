import { Body, Controller, Post } from "@nestjs/common";
import { RunnerService } from "./runner.service";
import { ExecuteDto } from "./runner.dto";

@Controller("requests")
export class RunnerController {
  constructor(private readonly runner: RunnerService) {}

  @Post("execute")
  execute(@Body() dto: ExecuteDto) {
    return this.runner.execute(dto);
  }
}
