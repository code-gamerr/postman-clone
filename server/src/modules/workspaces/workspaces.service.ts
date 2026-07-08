import { Injectable } from "@nestjs/common";

@Injectable()
export class WorkspacesService {
  listDemo() {
    return [
      {
        id: "ws_payment",
        name: "Payment Platform",
        visibility: "INTERNAL",
        members: 8,
        collections: 12,
        apis: 4,
        lastActivity: "2 hours ago",
      },
      {
        id: "ws_users",
        name: "User Service",
        visibility: "INTERNAL",
        members: 5,
        collections: 7,
        apis: 2,
        lastActivity: "Yesterday",
      },
      {
        id: "ws_ai",
        name: "AI Infrastructure",
        visibility: "PARTNER",
        members: 11,
        collections: 9,
        apis: 6,
        lastActivity: "3 days ago",
      },
    ];
  }
}
