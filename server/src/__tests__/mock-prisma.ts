import type {
  BoardRole,
  BoardVisibility,
  CardPriority,
  CardStatus,
  InvitationStatus,
  WorkspaceRole,
} from '@prisma/client';

export interface MockUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  avatarUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MockWorkspace {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  ownerId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface MockWorkspaceMember {
  id: string;
  workspaceId: string;
  userId: string;
  role: WorkspaceRole;
  joinedAt: Date;
  updatedAt: Date;
}

export interface MockBoard {
  id: string;
  workspaceId: string;
  title: string;
  description: string | null;
  background: string;
  visibility: BoardVisibility;
  position: number;
  isArchived: boolean;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface MockBoardMember {
  id: string;
  boardId: string;
  userId: string;
  role: BoardRole;
  addedAt: Date;
  updatedAt: Date;
}

export interface MockList {
  id: string;
  boardId: string;
  title: string;
  position: number;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface MockCard {
  id: string;
  listId: string;
  title: string;
  description: string | null;
  status: CardStatus;
  priority: CardPriority;
  position: number;
  dueDate: Date | null;
  isArchived: boolean;
  creatorId: string;
  assigneeId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MockLabel {
  id: string;
  boardId: string;
  name: string;
  color: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface MockComment {
  id: string;
  cardId: string;
  authorId: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface MockBoardAiSummary {
  id: string;
  boardId: string;
  summary: unknown;
  metrics: unknown;
  boardDataVersion: string;
  provider: string;
  model: string;
  generatedById: string;
  generatedAt: Date;
  updatedAt: Date;
}

export interface MockInvitation {
  id: string;
  workspaceId: string;
  email: string;
  role: WorkspaceRole;
  tokenHash: string;
  status: InvitationStatus;
  invitedById: string;
  expiresAt: Date;
  acceptedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MockStore {
  users: MockUser[];
  workspaces: MockWorkspace[];
  workspaceMembers: MockWorkspaceMember[];
  invitations: MockInvitation[];
  boards: MockBoard[];
  boardMembers: MockBoardMember[];
  boardStars: Array<{ boardId: string; userId: string; createdAt: Date }>;
  boardVisits: Array<{ boardId: string; userId: string; visitedAt: Date }>;
  lists: MockList[];
  cards: MockCard[];
  labels: MockLabel[];
  cardLabels: Array<{ cardId: string; labelId: string; assignedAt: Date }>;
  comments: MockComment[];
  boardAiSummaries: MockBoardAiSummary[];
  activityLogs: Array<{
    id: string;
    workspaceId: string;
    boardId: string | null;
    cardId: string | null;
    actorId: string;
    action: string;
    entityType: string;
    entityId: string;
    description: string | null;
    metadata: Record<string, unknown> | null;
    createdAt: Date;
  }>;
}

function pickUser(user: MockUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export function createMockPrisma() {
  let idSeq = 1;
  const nextId = (prefix: string) => `${prefix}_${idSeq++}`;

  const store: MockStore = {
    users: [],
    workspaces: [],
    workspaceMembers: [],
    invitations: [],
    boards: [],
    boardMembers: [],
    boardStars: [],
    boardVisits: [],
    lists: [],
    cards: [],
    labels: [],
    cardLabels: [],
    comments: [],
    boardAiSummaries: [],
    activityLogs: [],
  };

  const reset = () => {
    idSeq = 1;
    store.users = [];
    store.workspaces = [];
    store.workspaceMembers = [];
    store.invitations = [];
    store.boards = [];
    store.boardMembers = [];
    store.boardStars = [];
    store.boardVisits = [];
    store.lists = [];
    store.cards = [];
    store.labels = [];
    store.cardLabels = [];
    store.comments = [];
    store.boardAiSummaries = [];
    store.activityLogs = [];
  };

  const getCardLabels = (cardId: string) =>
    store.cardLabels
      .filter((cl) => cl.cardId === cardId)
      .map((cl) => ({
        label: store.labels.find((l) => l.id === cl.labelId)!,
      }))
      .filter((entry) => Boolean(entry.label));

  const formatCard = (c: MockCard) => ({
    ...c,
    creator: pickUser(store.users.find((u) => u.id === c.creatorId)!),
    assignee: c.assigneeId
      ? pickUser(store.users.find((u) => u.id === c.assigneeId)!)
      : null,
    labels: getCardLabels(c.id),
    _count: {
      comments: store.comments.filter((cm) => cm.cardId === c.id).length,
    },
  });

  const matchesCardWhere = (
    card: MockCard,
    where?: {
      isArchived?: boolean;
      title?: { contains?: string };
      priority?: CardPriority;
      labels?: { some?: { labelId?: string } };
      dueDate?: null | { lt?: Date; gte?: Date };
    }
  ): boolean => {
    if (!where) return !card.isArchived;
    if (where.isArchived !== undefined && card.isArchived !== where.isArchived) return false;
    if (
      where.title?.contains &&
      !card.title.toLowerCase().includes(where.title.contains.toLowerCase())
    ) {
      return false;
    }
    if (where.priority && card.priority !== where.priority) return false;
    if (where.labels?.some?.labelId) {
      const hasLabel = store.cardLabels.some(
        (cl) => cl.cardId === card.id && cl.labelId === where.labels!.some!.labelId
      );
      if (!hasLabel) return false;
    }
    if (where.dueDate === null && card.dueDate !== null) return false;
    if (where.dueDate && typeof where.dueDate === 'object') {
      if (!card.dueDate) return false;
      if (where.dueDate.lt && !(card.dueDate < where.dueDate.lt)) return false;
      if (where.dueDate.gte && !(card.dueDate >= where.dueDate.gte)) return false;
    }
    return true;
  };

  const prisma = {
    $queryRaw: async () => [{ '?column?': 1 }],
    $transaction: async <T>(fn: (tx: typeof prisma) => Promise<T>): Promise<T> => fn(prisma),

    user: {
      findUnique: async ({
        where,
        select,
      }: {
        where: { id?: string; email?: string };
        select?: Record<string, boolean>;
      }) => {
        const user = where.id
          ? store.users.find((u) => u.id === where.id)
          : store.users.find((u) => u.email === where.email);
        if (!user) return null;
        if (!select) return user;
        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(select)) {
          if (v) out[k] = user[k as keyof MockUser];
        }
        return out;
      },
      create: async ({
        data,
        select,
      }: {
        data: { name: string; email: string; passwordHash: string };
        select?: Record<string, boolean>;
      }) => {
        const now = new Date();
        const user: MockUser = {
          id: nextId('user'),
          name: data.name,
          email: data.email,
          passwordHash: data.passwordHash,
          avatarUrl: null,
          createdAt: now,
          updatedAt: now,
        };
        store.users.push(user);
        if (!select) return user;
        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(select)) {
          if (v) out[k] = user[k as keyof MockUser];
        }
        return out;
      },
      update: async ({
        where,
        data,
        select,
      }: {
        where: { id: string };
        data: Partial<Pick<MockUser, 'name' | 'avatarUrl' | 'passwordHash'>>;
        select?: Record<string, boolean>;
      }) => {
        const user = store.users.find((u) => u.id === where.id)!;
        Object.assign(user, data, { updatedAt: new Date() });
        if (!select) return user;
        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(select)) {
          if (v) out[k] = user[k as keyof MockUser];
        }
        return out;
      },
    },

    workspace: {
      findUnique: async ({
        where,
        select,
        include,
      }: {
        where: { id?: string; slug?: string };
        select?: Record<string, boolean>;
        include?: Record<string, unknown>;
      }) => {
        const ws = where.id
          ? store.workspaces.find((w) => w.id === where.id)
          : store.workspaces.find((w) => w.slug === where.slug);
        if (!ws) return null;
        if (select) return { id: ws.id };

        const owner = store.users.find((u) => u.id === ws.ownerId)!;
        const membersCfg = include?.members as { where?: { userId?: string } } | undefined;
        const wsMembers = store.workspaceMembers
          .filter(
            (m) =>
              m.workspaceId === ws.id &&
              (!membersCfg?.where?.userId || m.userId === membersCfg.where.userId)
          )
          .map((m) => ({
            ...m,
            user: pickUser(store.users.find((u) => u.id === m.userId)!),
          }));

        const wsBoards = store.boards
          .filter((b) => b.workspaceId === ws.id && !b.isArchived)
          .sort((a, b) => a.position - b.position)
          .map((b) => ({
            ...b,
            createdBy: pickUser(store.users.find((u) => u.id === b.createdById)!),
            stars: store.boardStars.filter((s) => s.boardId === b.id),
            _count: {
              lists: store.lists.filter((l) => l.boardId === b.id && !l.isArchived).length,
            },
          }));

        return {
          ...ws,
          owner: pickUser(owner),
          members: wsMembers,
          boards: wsBoards,
          _count: {
            members: store.workspaceMembers.filter((m) => m.workspaceId === ws.id).length,
            boards: store.boards.filter((b) => b.workspaceId === ws.id && !b.isArchived).length,
          },
        };
      },

      findMany: async ({ where }: { where?: { members?: { some?: { userId?: string } } } }) => {
        const userId = where?.members?.some?.userId;
        return store.workspaces
          .filter(
            (ws) =>
              !userId ||
              store.workspaceMembers.some((m) => m.workspaceId === ws.id && m.userId === userId)
          )
          .map((ws) => ({
            ...ws,
            owner: pickUser(store.users.find((u) => u.id === ws.ownerId)!),
            members: store.workspaceMembers.filter(
              (m) => m.workspaceId === ws.id && (!userId || m.userId === userId)
            ),
            _count: {
              members: store.workspaceMembers.filter((m) => m.workspaceId === ws.id).length,
              boards: store.boards.filter((b) => b.workspaceId === ws.id && !b.isArchived).length,
            },
          }));
      },

      count: async ({ where }: { where?: { members?: { some?: { userId?: string } } } }) => {
        const userId = where?.members?.some?.userId;
        return store.workspaces.filter(
          (ws) =>
            !userId ||
            store.workspaceMembers.some((m) => m.workspaceId === ws.id && m.userId === userId)
        ).length;
      },

      create: async ({
        data,
      }: {
        data: { name: string; slug: string; description: string | null; ownerId: string };
      }) => {
        const now = new Date();
        const ws: MockWorkspace = {
          id: nextId('ws'),
          name: data.name,
          slug: data.slug,
          description: data.description,
          ownerId: data.ownerId,
          createdAt: now,
          updatedAt: now,
        };
        store.workspaces.push(ws);
        return {
          ...ws,
          owner: pickUser(store.users.find((u) => u.id === ws.ownerId)!),
          _count: { members: 1, boards: 0 },
        };
      },

      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Partial<MockWorkspace>;
      }) => {
        const ws = store.workspaces.find((w) => w.id === where.id)!;
        Object.assign(ws, data, { updatedAt: new Date() });
        return {
          ...ws,
          owner: pickUser(store.users.find((u) => u.id === ws.ownerId)!),
          _count: {
            members: store.workspaceMembers.filter((m) => m.workspaceId === ws.id).length,
            boards: store.boards.filter((b) => b.workspaceId === ws.id && !b.isArchived).length,
          },
        };
      },

      delete: async ({ where }: { where: { id: string } }) => {
        const idx = store.workspaces.findIndex((w) => w.id === where.id);
        const [removed] = store.workspaces.splice(idx, 1);
        const boardIds = store.boards.filter((b) => b.workspaceId === where.id).map((b) => b.id);
        store.boards = store.boards.filter((b) => b.workspaceId !== where.id);
        store.lists = store.lists.filter((l) => !boardIds.includes(l.boardId));
        return { id: removed.id, name: removed.name };
      },
    },

    workspaceMember: {
      findMany: async ({ where }: { where: { workspaceId: string } }) => {
        return store.workspaceMembers
          .filter((m) => m.workspaceId === where.workspaceId)
          .map((m) => ({
            ...m,
            user: pickUser(store.users.find((u) => u.id === m.userId)!),
          }));
      },
      findFirst: async ({
        where,
      }: {
        where: { id?: string; workspaceId?: string; user?: { email?: string } };
      }) => {
        const found = store.workspaceMembers.find((m) => {
          if (where.id && m.id !== where.id) return false;
          if (where.workspaceId && m.workspaceId !== where.workspaceId) return false;
          if (where.user?.email) {
            const u = store.users.find((usr) => usr.id === m.userId);
            if (!u || u.email !== where.user.email) return false;
          }
          return true;
        });
        if (!found) return null;
        return {
          ...found,
          user: pickUser(store.users.find((u) => u.id === found.userId)!),
        };
      },
      findUnique: async ({
        where,
      }: {
        where: { workspaceId_userId: { workspaceId: string; userId: string } };
      }) => {
        const found = store.workspaceMembers.find(
          (m) =>
            m.workspaceId === where.workspaceId_userId.workspaceId &&
            m.userId === where.workspaceId_userId.userId
        );
        if (!found) return null;
        return {
          ...found,
          user: pickUser(store.users.find((u) => u.id === found.userId)!),
        };
      },
      create: async ({
        data,
      }: {
        data: { workspaceId: string; userId: string; role: WorkspaceRole };
      }) => {
        const now = new Date();
        const member: MockWorkspaceMember = {
          id: nextId('wsm'),
          workspaceId: data.workspaceId,
          userId: data.userId,
          role: data.role,
          joinedAt: now,
          updatedAt: now,
        };
        store.workspaceMembers.push(member);
        return member;
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: { role: WorkspaceRole };
      }) => {
        const member = store.workspaceMembers.find((m) => m.id === where.id)!;
        member.role = data.role;
        member.updatedAt = new Date();
        return {
          ...member,
          user: pickUser(store.users.find((u) => u.id === member.userId)!),
        };
      },
      delete: async ({ where }: { where: { id: string } }) => {
        const idx = store.workspaceMembers.findIndex((m) => m.id === where.id);
        const [removed] = store.workspaceMembers.splice(idx, 1);
        return removed;
      },
      deleteMany: async ({ where }: { where: { workspaceId: string } }) => {
        store.workspaceMembers = store.workspaceMembers.filter(
          (m) => m.workspaceId !== where.workspaceId
        );
      },
    },

    workspaceInvitation: {
      findFirst: async ({
        where,
      }: {
        where: { id?: string; workspaceId?: string; email?: string; status?: InvitationStatus };
      }) => {
        const found = store.invitations.find(
          (inv) =>
            (!where.id || inv.id === where.id) &&
            (!where.workspaceId || inv.workspaceId === where.workspaceId) &&
            (!where.email || inv.email === where.email) &&
            (!where.status || inv.status === where.status)
        );
        if (!found) return null;
        return {
          ...found,
          invitedBy: pickUser(store.users.find((u) => u.id === found.invitedById)!),
        };
      },
      findMany: async ({ where }: { where: { workspaceId: string } }) => {
        return store.invitations
          .filter((inv) => inv.workspaceId === where.workspaceId)
          .map((inv) => ({
            ...inv,
            invitedBy: pickUser(store.users.find((u) => u.id === inv.invitedById)!),
          }));
      },
      findUnique: async ({ where }: { where: { tokenHash: string } }) => {
        const found = store.invitations.find((inv) => inv.tokenHash === where.tokenHash);
        if (!found) return null;
        const ws = store.workspaces.find((w) => w.id === found.workspaceId)!;
        return {
          ...found,
          workspace: { id: ws.id, name: ws.name, slug: ws.slug },
          invitedBy: pickUser(store.users.find((u) => u.id === found.invitedById)!),
        };
      },
      create: async ({
        data,
      }: {
        data: {
          workspaceId: string;
          email: string;
          role: WorkspaceRole;
          tokenHash: string;
          invitedById: string;
          expiresAt: Date;
          status: InvitationStatus;
        };
      }) => {
        const now = new Date();
        const inv: MockInvitation = {
          id: nextId('inv'),
          ...data,
          acceptedAt: null,
          createdAt: now,
          updatedAt: now,
        };
        store.invitations.push(inv);
        return {
          ...inv,
          invitedBy: pickUser(store.users.find((u) => u.id === inv.invitedById)!),
        };
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Partial<MockInvitation>;
      }) => {
        const inv = store.invitations.find((item) => item.id === where.id)!;
        Object.assign(inv, data, { updatedAt: new Date() });
        return {
          ...inv,
          invitedBy: pickUser(store.users.find((u) => u.id === inv.invitedById)!),
        };
      },
    },

    board: {
      aggregate: async ({ where }: { where: { workspaceId: string } }) => {
        const boards = store.boards.filter(
          (b) => b.workspaceId === where.workspaceId && !b.isArchived
        );
        const maxPos = boards.reduce((max, b) => Math.max(max, b.position), -1);
        return { _max: { position: boards.length ? maxPos : null } };
      },
      create: async ({
        data,
      }: {
        data: {
          workspaceId: string;
          title: string;
          description: string | null;
          background: string;
          visibility: BoardVisibility;
          position: number;
          createdById: string;
        };
      }) => {
        const now = new Date();
        const board: MockBoard = {
          id: nextId('board'),
          ...data,
          isArchived: false,
          createdAt: now,
          updatedAt: now,
        };
        store.boards.push(board);
        const ws = store.workspaces.find((w) => w.id === board.workspaceId)!;
        const creator = store.users.find((u) => u.id === board.createdById)!;
        return {
          ...board,
          workspace: { id: ws.id, name: ws.name, slug: ws.slug },
          createdBy: pickUser(creator),
          _count: { lists: 0 },
        };
      },
      findUnique: async ({
        where,
        include,
      }: {
        where: { id: string };
        include?: Record<string, unknown>;
      }) => {
        const board = store.boards.find((b) => b.id === where.id);
        if (!board) return null;
        const ws = store.workspaces.find((w) => w.id === board.workspaceId)!;
        const creator = store.users.find((u) => u.id === board.createdById)!;

        const membersCfg = include?.members as { where?: { userId?: string } } | undefined;
        const starsCfg = include?.stars as { where?: { userId?: string } } | undefined;
        const workspaceInclude = include?.workspace as
          | {
              select?: { members?: { where?: { userId?: string } } };
              include?: { members?: { where?: { userId?: string } } };
            }
          | undefined;
        const wsMembersCfg =
          workspaceInclude?.select?.members ?? workspaceInclude?.include?.members;
        const listsInclude = include?.lists as
          | { include?: { cards?: { where?: Parameters<typeof matchesCardWhere>[1] } } }
          | undefined;
        const cardWhere = listsInclude?.include?.cards?.where;

        const wsMembers = store.workspaceMembers
          .filter(
            (m) =>
              m.workspaceId === ws.id &&
              (!wsMembersCfg?.where?.userId || m.userId === wsMembersCfg.where.userId)
          )
          .map((m) => ({
            ...m,
            user: pickUser(store.users.find((u) => u.id === m.userId)!),
          }));
        const wsOwner = pickUser(store.users.find((u) => u.id === ws.ownerId)!);
        const boardMembers = store.boardMembers
          .filter(
            (m) =>
              m.boardId === board.id &&
              (!membersCfg?.where?.userId || m.userId === membersCfg.where.userId)
          )
          .map((m) => ({
            ...m,
            user: pickUser(store.users.find((u) => u.id === m.userId)!),
          }));
        const stars = store.boardStars.filter(
          (s) =>
            s.boardId === board.id &&
            (!starsCfg?.where?.userId || s.userId === starsCfg.where.userId)
        );
        const labels = store.labels
          .filter((l) => l.boardId === board.id)
          .sort((a, b) => a.name.localeCompare(b.name));
        const lists = store.lists
          .filter((l) => l.boardId === board.id && !l.isArchived)
          .sort((a, b) => a.position - b.position)
          .map((l) => ({
            ...l,
            cards: store.cards
              .filter((c) => c.listId === l.id && matchesCardWhere(c, cardWhere))
              .sort((a, b) => a.position - b.position)
              .map(formatCard),
          }));

        return {
          ...board,
          workspace: {
            id: ws.id,
            name: ws.name,
            slug: ws.slug,
            ownerId: ws.ownerId,
            owner: wsOwner,
            members: wsMembers,
          },
          createdBy: pickUser(creator),
          members: boardMembers,
          stars,
          labels,
          lists,
        };
      },
      findMany: async ({ where }: { where: { workspaceId?: string } }) => {
        return store.boards
          .filter((b) => !b.isArchived && (!where.workspaceId || b.workspaceId === where.workspaceId))
          .map((b) => {
            const ws = store.workspaces.find((w) => w.id === b.workspaceId)!;
            return {
              ...b,
              workspace: { id: ws.id, name: ws.name, slug: ws.slug },
              createdBy: pickUser(store.users.find((u) => u.id === b.createdById)!),
              stars: store.boardStars.filter((s) => s.boardId === b.id),
              _count: {
                lists: store.lists.filter((l) => l.boardId === b.id && !l.isArchived).length,
              },
            };
          });
      },
      count: async ({ where }: { where: { workspaceId?: string } }) => {
        return store.boards.filter(
          (b) => !b.isArchived && (!where.workspaceId || b.workspaceId === where.workspaceId)
        ).length;
      },
      update: async ({ where, data }: { where: { id: string }; data: Partial<MockBoard> }) => {
        const board = store.boards.find((b) => b.id === where.id)!;
        Object.assign(board, data, { updatedAt: new Date() });
        const ws = store.workspaces.find((w) => w.id === board.workspaceId)!;
        return {
          ...board,
          workspace: { id: ws.id, name: ws.name, slug: ws.slug },
          createdBy: pickUser(store.users.find((u) => u.id === board.createdById)!),
          stars: store.boardStars.filter((s) => s.boardId === board.id),
          _count: {
            lists: store.lists.filter((l) => l.boardId === board.id && !l.isArchived).length,
          },
        };
      },
      delete: async ({ where }: { where: { id: string } }) => {
        const idx = store.boards.findIndex((b) => b.id === where.id);
        const [removed] = store.boards.splice(idx, 1);
        return { id: removed.id, title: removed.title, workspaceId: removed.workspaceId };
      },
    },

    boardMember: {
      findFirst: async ({
        where,
      }: {
        where: { boardId: string; userId: string };
      }) => {
        return (
          store.boardMembers.find(
            (m) => m.boardId === where.boardId && m.userId === where.userId
          ) ?? null
        );
      },
      create: async ({
        data,
      }: {
        data: { boardId: string; userId: string; role: BoardRole };
      }) => {
        const now = new Date();
        const bm: MockBoardMember = {
          id: nextId('bm'),
          boardId: data.boardId,
          userId: data.userId,
          role: data.role,
          addedAt: now,
          updatedAt: now,
        };
        store.boardMembers.push(bm);
        return bm;
      },
      deleteMany: async ({
        where,
      }: {
        where: { boardId?: string; userId?: string; board?: { workspaceId?: string } };
      }) => {
        store.boardMembers = store.boardMembers.filter((m) => {
          if (where.boardId && m.boardId === where.boardId) return false;
          if (where.userId && where.board?.workspaceId) {
            const b = store.boards.find((brd) => brd.id === m.boardId);
            if (m.userId === where.userId && b?.workspaceId === where.board.workspaceId) {
              return false;
            }
          }
          return true;
        });
      },
    },

    boardStar: {
      findUnique: async ({
        where,
      }: {
        where: { boardId_userId: { boardId: string; userId: string } };
      }) => {
        return (
          store.boardStars.find(
            (s) =>
              s.boardId === where.boardId_userId.boardId &&
              s.userId === where.boardId_userId.userId
          ) ?? null
        );
      },
      create: async ({ data }: { data: { boardId: string; userId: string } }) => {
        const star = { ...data, createdAt: new Date() };
        store.boardStars.push(star);
        return star;
      },
      delete: async ({
        where,
      }: {
        where: { boardId_userId: { boardId: string; userId: string } };
      }) => {
        store.boardStars = store.boardStars.filter(
          (s) =>
            !(
              s.boardId === where.boardId_userId.boardId &&
              s.userId === where.boardId_userId.userId
            )
        );
      },
      deleteMany: async ({ where }: { where: { boardId: string } }) => {
        store.boardStars = store.boardStars.filter((s) => s.boardId !== where.boardId);
      },
    },

    boardVisit: {
      upsert: async ({
        where,
      }: {
        where: { boardId_userId: { boardId: string; userId: string } };
      }) => {
        const existing = store.boardVisits.find(
          (v) =>
            v.boardId === where.boardId_userId.boardId &&
            v.userId === where.boardId_userId.userId
        );
        if (existing) {
          existing.visitedAt = new Date();
          return existing;
        }
        const visit = { ...where.boardId_userId, visitedAt: new Date() };
        store.boardVisits.push(visit);
        return visit;
      },
      deleteMany: async ({ where }: { where: { boardId: string } }) => {
        store.boardVisits = store.boardVisits.filter((v) => v.boardId !== where.boardId);
      },
    },

    list: {
      aggregate: async ({ where }: { where: { boardId: string } }) => {
        const lists = store.lists.filter((l) => l.boardId === where.boardId && !l.isArchived);
        const maxPos = lists.reduce((max, l) => Math.max(max, l.position), -1);
        return { _max: { position: lists.length ? maxPos : null } };
      },
      create: async ({
        data,
      }: {
        data: { boardId: string; title: string; position: number };
      }) => {
        const now = new Date();
        const list: MockList = {
          id: nextId('list'),
          boardId: data.boardId,
          title: data.title,
          position: data.position,
          isArchived: false,
          createdAt: now,
          updatedAt: now,
        };
        store.lists.push(list);
        return { ...list, _count: { cards: 0 } };
      },
      findUnique: async ({ where }: { where: { id: string } }) => {
        return store.lists.find((l) => l.id === where.id) ?? null;
      },
      findMany: async ({ where }: { where: { boardId: string } }) => {
        return store.lists
          .filter((l) => l.boardId === where.boardId && !l.isArchived)
          .sort((a, b) => a.position - b.position);
      },
      update: async ({ where, data }: { where: { id: string }; data: Partial<MockList> }) => {
        const list = store.lists.find((l) => l.id === where.id)!;
        Object.assign(list, data, { updatedAt: new Date() });
        return {
          ...list,
          _count: {
            cards: store.cards.filter((c) => c.listId === list.id && !c.isArchived).length,
          },
        };
      },
      delete: async ({ where }: { where: { id: string } }) => {
        const idx = store.lists.findIndex((l) => l.id === where.id);
        const [removed] = store.lists.splice(idx, 1);
        store.cards = store.cards.filter((c) => c.listId !== where.id);
        return removed;
      },
    },

    card: {
      aggregate: async ({ where }: { where: { listId: string; isArchived?: boolean } }) => {
        const cards = store.cards.filter(
          (c) =>
            c.listId === where.listId &&
            (where.isArchived === undefined || c.isArchived === where.isArchived)
        );
        const maxPos = cards.reduce((max, c) => Math.max(max, c.position), -1);
        return { _max: { position: cards.length ? maxPos : null } };
      },
      create: async ({
        data,
      }: {
        data: {
          listId: string;
          creatorId: string;
          assigneeId?: string | null;
          title: string;
          description: string | null;
          priority: CardPriority;
          status: CardStatus;
          dueDate: Date | null;
          position: number;
          labels?: { create: Array<{ labelId: string }> };
        };
      }) => {
        const now = new Date();
        const card: MockCard = {
          id: nextId('card'),
          listId: data.listId,
          creatorId: data.creatorId,
          title: data.title,
          description: data.description,
          priority: data.priority,
          status: data.status,
          dueDate: data.dueDate,
          position: data.position,
          isArchived: false,
          assigneeId: data.assigneeId ?? null,
          createdAt: now,
          updatedAt: now,
        };
        store.cards.push(card);
        if (data.labels?.create) {
          for (const item of data.labels.create) {
            store.cardLabels.push({
              cardId: card.id,
              labelId: item.labelId,
              assignedAt: now,
            });
          }
        }
        return formatCard(card);
      },
      findUnique: async ({ where }: { where: { id: string } }) => {
        const card = store.cards.find((c) => c.id === where.id);
        if (!card) return null;
        const list = store.lists.find((l) => l.id === card.listId)!;
        const board = store.boards.find((b) => b.id === list.boardId)!;
        const ws = store.workspaces.find((w) => w.id === board.workspaceId)!;
        return {
          ...formatCard(card),
          list: {
            ...list,
            board: {
              id: board.id,
              title: board.title,
              workspace: { id: ws.id, name: ws.name },
            },
          },
          comments: store.comments
            .filter((cm) => cm.cardId === card.id)
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
            .map((cm) => ({
              ...cm,
              author: pickUser(store.users.find((u) => u.id === cm.authorId)!),
            })),
          activityLogs: store.activityLogs
            .filter((a) => a.cardId === card.id)
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
            .map((a) => ({
              ...a,
              actor: pickUser(store.users.find((u) => u.id === a.actorId)!),
            })),
        };
      },
      findMany: async ({
        where,
      }: {
        where: {
          listId?: string;
          isArchived?: boolean;
          id?: { not?: string };
          list?: { boardId?: string };
        };
      }) => {
        return store.cards
          .filter(
            (c) =>
              (!where.listId || c.listId === where.listId) &&
              (where.isArchived === undefined || c.isArchived === where.isArchived) &&
              (!where.id?.not || c.id !== where.id.not) &&
              (!where.list?.boardId ||
                store.lists.find((l) => l.id === c.listId)?.boardId === where.list.boardId)
          )
          .sort((a, b) => a.position - b.position)
          .map((c) => ({
            ...formatCard(c),
            list: store.lists.find((l) => l.id === c.listId)!,
          }));
      },
      count: async ({
        where,
      }: {
        where: { listId?: string; isArchived?: boolean; list?: { boardId?: string } };
      }) => {
        return store.cards.filter(
          (c) =>
            (!where.listId || c.listId === where.listId) &&
            (where.isArchived === undefined || c.isArchived === where.isArchived) &&
            (!where.list?.boardId ||
              store.lists.find((l) => l.id === c.listId)?.boardId === where.list.boardId)
        ).length;
      },
      update: async ({ where, data }: { where: { id: string }; data: Partial<MockCard> }) => {
        const card = store.cards.find((c) => c.id === where.id)!;
        Object.assign(card, data, { updatedAt: new Date() });
        return formatCard(card);
      },
      updateMany: async ({
        where,
        data,
      }: {
        where: { assigneeId?: string; list?: { board?: { workspaceId?: string } } };
        data: Partial<MockCard>;
      }) => {
        let count = 0;
        for (const card of store.cards) {
          if (where.assigneeId && card.assigneeId !== where.assigneeId) continue;
          if (where.list?.board?.workspaceId) {
            const list = store.lists.find((l) => l.id === card.listId);
            const board = list ? store.boards.find((b) => b.id === list.boardId) : null;
            if (!board || board.workspaceId !== where.list.board.workspaceId) continue;
          }
          Object.assign(card, data, { updatedAt: new Date() });
          count += 1;
        }
        return { count };
      },
      delete: async ({ where }: { where: { id: string } }) => {
        const idx = store.cards.findIndex((c) => c.id === where.id);
        const [removed] = store.cards.splice(idx, 1);
        store.cardLabels = store.cardLabels.filter((cl) => cl.cardId !== where.id);
        store.comments = store.comments.filter((cm) => cm.cardId !== where.id);
        return removed;
      },
    },

    label: {
      findUnique: async ({
        where,
      }: {
        where: { id?: string; boardId_name?: { boardId: string; name: string } };
      }) => {
        if (where.id) {
          return store.labels.find((l) => l.id === where.id) ?? null;
        }
        if (where.boardId_name) {
          return (
            store.labels.find(
              (l) =>
                l.boardId === where.boardId_name!.boardId &&
                l.name === where.boardId_name!.name
            ) ?? null
          );
        }
        return null;
      },
      findMany: async ({ where }: { where: { boardId: string } }) => {
        return store.labels
          .filter((l) => l.boardId === where.boardId)
          .sort((a, b) => a.name.localeCompare(b.name));
      },
      create: async ({ data }: { data: { boardId: string; name: string; color: string } }) => {
        const now = new Date();
        const label: MockLabel = {
          id: nextId('label'),
          boardId: data.boardId,
          name: data.name,
          color: data.color,
          createdAt: now,
          updatedAt: now,
        };
        store.labels.push(label);
        return label;
      },
      update: async ({ where, data }: { where: { id: string }; data: Partial<MockLabel> }) => {
        const label = store.labels.find((l) => l.id === where.id)!;
        Object.assign(label, data, { updatedAt: new Date() });
        return label;
      },
      delete: async ({ where }: { where: { id: string } }) => {
        const idx = store.labels.findIndex((l) => l.id === where.id);
        const [removed] = store.labels.splice(idx, 1);
        store.cardLabels = store.cardLabels.filter((cl) => cl.labelId !== where.id);
        return removed;
      },
    },

    cardLabel: {
      findMany: async ({ where }: { where: { cardId: string } }) => {
        return store.cardLabels.filter((cl) => cl.cardId === where.cardId);
      },
      findUnique: async ({
        where,
      }: {
        where: { cardId_labelId: { cardId: string; labelId: string } };
      }) => {
        return (
          store.cardLabels.find(
            (cl) =>
              cl.cardId === where.cardId_labelId.cardId &&
              cl.labelId === where.cardId_labelId.labelId
          ) ?? null
        );
      },
      create: async ({ data }: { data: { cardId: string; labelId: string } }) => {
        const item = { ...data, assignedAt: new Date() };
        store.cardLabels.push(item);
        return item;
      },
      delete: async ({
        where,
      }: {
        where: { cardId_labelId: { cardId: string; labelId: string } };
      }) => {
        store.cardLabels = store.cardLabels.filter(
          (cl) =>
            !(
              cl.cardId === where.cardId_labelId.cardId &&
              cl.labelId === where.cardId_labelId.labelId
            )
        );
      },
    },

    comment: {
      create: async ({ data }: { data: { cardId: string; authorId: string; content: string } }) => {
        const now = new Date();
        const comment: MockComment = {
          id: nextId('cmt'),
          cardId: data.cardId,
          authorId: data.authorId,
          content: data.content,
          createdAt: now,
          updatedAt: now,
        };
        store.comments.push(comment);
        return {
          ...comment,
          author: pickUser(store.users.find((u) => u.id === comment.authorId)!),
        };
      },
      findMany: async ({
        where,
        take,
      }: {
        where: { cardId?: string | { in: string[] } };
        take?: number;
      }) => {
        const cardIds =
          typeof where.cardId === 'string'
            ? new Set([where.cardId])
            : where.cardId?.in
              ? new Set(where.cardId.in)
              : null;
        const filtered = store.comments
          .filter((cm) => !cardIds || cardIds.has(cm.cardId))
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
          .map((cm) => {
            const card = store.cards.find((c) => c.id === cm.cardId);
            return {
              ...cm,
              author: pickUser(store.users.find((u) => u.id === cm.authorId)!),
              card: card ? { id: card.id, title: card.title } : undefined,
            };
          });
        return typeof take === 'number' ? filtered.slice(0, take) : filtered;
      },
      count: async ({ where }: { where: { cardId: string } }) => {
        return store.comments.filter((cm) => cm.cardId === where.cardId).length;
      },
      findUnique: async ({ where }: { where: { id: string } }) => {
        const cm = store.comments.find((item) => item.id === where.id);
        if (!cm) return null;
        const card = store.cards.find((c) => c.id === cm.cardId)!;
        const list = store.lists.find((l) => l.id === card.listId)!;
        return {
          ...cm,
          card: {
            id: card.id,
            title: card.title,
            isArchived: card.isArchived,
            list: {
              id: list.id,
              boardId: list.boardId,
              isArchived: list.isArchived,
            },
          },
        };
      },
      update: async ({ where, data }: { where: { id: string }; data: { content: string } }) => {
        const cm = store.comments.find((item) => item.id === where.id)!;
        cm.content = data.content;
        cm.updatedAt = new Date(cm.createdAt.getTime() + 1000);
        return {
          ...cm,
          author: pickUser(store.users.find((u) => u.id === cm.authorId)!),
        };
      },
      delete: async ({ where }: { where: { id: string } }) => {
        const idx = store.comments.findIndex((item) => item.id === where.id);
        const [removed] = store.comments.splice(idx, 1);
        return removed;
      },
    },

    activityLog: {
      create: async ({
        data,
      }: {
        data: {
          workspaceId: string;
          boardId?: string;
          cardId?: string;
          actorId: string;
          action: string;
          entityType: string;
          entityId: string;
          description?: string;
          metadata?: Record<string, unknown>;
        };
      }) => {
        const log = {
          id: nextId('act'),
          workspaceId: data.workspaceId,
          boardId: data.boardId ?? null,
          cardId: data.cardId ?? null,
          actorId: data.actorId,
          action: data.action,
          entityType: data.entityType,
          entityId: data.entityId,
          description: data.description ?? null,
          metadata: data.metadata ?? null,
          createdAt: new Date(),
        };
        store.activityLogs.push(log);
        return log;
      },
      findMany: async ({ where }: { where: { boardId?: string } }) => {
        return store.activityLogs
          .filter((a) => !where.boardId || a.boardId === where.boardId)
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
          .map((a) => ({
            ...a,
            actor: pickUser(store.users.find((u) => u.id === a.actorId)!),
            card: a.cardId
              ? (() => {
                  const found = store.cards.find((c) => c.id === a.cardId);
                  return found ? { id: found.id, title: found.title } : null;
                })()
              : null,
          }));
      },
      count: async ({ where }: { where: { boardId?: string } }) => {
        return store.activityLogs.filter((a) => !where.boardId || a.boardId === where.boardId)
          .length;
      },
      deleteMany: async ({ where }: { where: { workspaceId: string } }) => {
        store.activityLogs = store.activityLogs.filter(
          (a) => a.workspaceId !== where.workspaceId
        );
      },
    },

    boardAiSummary: {
      findUnique: async ({ where }: { where: { boardId: string } }) => {
        const found = store.boardAiSummaries.find((s) => s.boardId === where.boardId);
        if (!found) return null;
        const generator = store.users.find((u) => u.id === found.generatedById);
        return {
          ...found,
          generatedBy: generator ? pickUser(generator) : null,
        };
      },
      upsert: async ({
        where,
        create,
        update,
      }: {
        where: { boardId: string };
        create: {
          boardId: string;
          summary: unknown;
          metrics: unknown;
          boardDataVersion: string;
          provider: string;
          model: string;
          generatedById: string;
          generatedAt?: Date;
        };
        update: {
          summary: unknown;
          metrics: unknown;
          boardDataVersion: string;
          provider: string;
          model: string;
          generatedById: string;
          generatedAt?: Date;
        };
      }) => {
        const now = new Date();
        const existing = store.boardAiSummaries.find((s) => s.boardId === where.boardId);
        if (existing) {
          Object.assign(existing, update, {
            generatedAt: update.generatedAt ?? now,
            updatedAt: now,
          });
          const generator = store.users.find((u) => u.id === existing.generatedById);
          return {
            ...existing,
            generatedBy: generator ? pickUser(generator) : null,
          };
        }
        const record: MockBoardAiSummary = {
          id: nextId('aisum'),
          boardId: create.boardId,
          summary: create.summary,
          metrics: create.metrics,
          boardDataVersion: create.boardDataVersion,
          provider: create.provider,
          model: create.model,
          generatedById: create.generatedById,
          generatedAt: create.generatedAt ?? now,
          updatedAt: now,
        };
        store.boardAiSummaries.push(record);
        const generator = store.users.find((u) => u.id === record.generatedById);
        return {
          ...record,
          generatedBy: generator ? pickUser(generator) : null,
        };
      },
      deleteMany: async ({ where }: { where: { boardId: string } }) => {
        store.boardAiSummaries = store.boardAiSummaries.filter(
          (s) => s.boardId !== where.boardId
        );
      },
    },
  };

  return { store, prisma, reset };
}
