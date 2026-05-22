# MobX State Management
## Integration Guide for React Native — RNTDDNirApp

> MobX replaces scattered `useState` and prop-drilling with a reactive central
> store. Screens read observable state and call actions — no boilerplate, no
> reducers, no dispatch.

---

## Table of Contents

1. [Core Concepts](#1-core-concepts)
2. [Installation](#2-installation)
3. [Babel Configuration](#3-babel-configuration)
4. [Project Structure](#4-project-structure)
5. [Example 1 — UserStore](#5-example-1--userstore)
6. [Example 2 — AnnouncementStore](#6-example-2--announcementstore)
7. [Wiring Stores to Screens](#7-wiring-stores-to-screens)
8. [Testing MobX Stores](#8-testing-mobx-stores)
9. [Testing Observer Components](#9-testing-observer-components)
10. [SOLID Principles Applied](#10-solid-principles-applied)
11. [Common Errors](#11-common-errors)
12. [Quick Reference](#12-quick-reference)

---

## 1. Core Concepts

```mermaid
flowchart LR
    OBS[Observable State\nuser, loading, error] -->|changes trigger| COMP
    COMP[Computed Values\ndisplayUsername\npreviousLogins] -->|derived from| OBS
    ACT[Actions\nlogin\nlogout\nrefresh] -->|mutate| OBS
    OBS -->|re-renders| SC[observer\nScreen Components]
    SC -->|call| ACT

    style OBS fill:#4F46E5,color:#fff
    style ACT fill:#059669,color:#fff
    style COMP fill:#0891B2,color:#fff
    style SC fill:#D97706,color:#fff
```

| Concept | Decorator / API | What it does |
|---|---|---|
| **Observable** | `makeAutoObservable` | Marks class fields as reactive state |
| **Action** | auto via `makeAutoObservable` | Methods that mutate state — updates are batched |
| **Computed** | `get` property | Derived value — recalculated only when dependencies change |
| **Observer** | `observer()` HOC | Makes a React component re-render when observables it reads change |
| **runInAction** | `runInAction(() => {})` | Wraps mutations inside async code (required outside action scope) |

### Why MobX over plain useState?

```mermaid
flowchart TD
    subgraph WITHOUT[Without MobX]
        S1[LoginScreen\nstores user in state] -->|passes via nav params| S2[HomeScreen\ncalls getUser again]
        S2 -->|passes via props| S3[ProfileScreen\ncalls getUser again]
        note1[Same data fetched 3 times\nStale state if one screen updates]
    end

    subgraph WITH[With MobX]
        ST[UserStore\nuser loaded once] --> SC1[LoginScreen]
        ST --> SC2[HomeScreen]
        ST --> SC3[ProfileScreen]
        note2[One source of truth\nAll screens always in sync]
    end

    style WITHOUT fill:#E74C3C,color:#fff
    style WITH fill:#27AE60,color:#fff
```

---

## 2. Installation

```sh
npm install mobx mobx-react-lite
```

| Package | Purpose |
|---|---|
| `mobx` | Core library — observables, actions, computed |
| `mobx-react-lite` | React bindings — `observer()`, `useLocalObservable` |

Verify the install:

```sh
# Should print the installed version
node -e "console.log(require('mobx/package.json').version)"
```

---

## 3. Babel Configuration

No decorators are used in this guide. `makeAutoObservable` works without any
Babel plugins — skip this step unless you want the `@observable` decorator
syntax.

```js
// babel.config.js — no changes needed for makeAutoObservable style
module.exports = {
  presets: ['module:@react-native/babel-preset'],
};
```

If you later want decorator syntax (`@observable`, `@action`), add:

```js
plugins: [
  ['@babel/plugin-proposal-decorators', { legacy: true }],
  ['@babel/plugin-proposal-class-properties', { loose: true }],
],
```

---

## 4. Project Structure

```mermaid
graph TD
    ROOT[src/] --> STORES[stores/]
    ROOT --> SCREENS[screens/]
    ROOT --> API[api/]
    ROOT --> STORAGE[storage/]

    STORES --> US[UserStore.ts]
    STORES --> AS[AnnouncementStore.ts]

    SCREENS --> LS[LoginScreen.tsx\nreads userStore]
    SCREENS --> HS[HomeScreen.tsx\nreads userStore + announcementStore]
    SCREENS --> PS[ProfileScreen.tsx\ncalls userStore.refresh]

    US -->|calls| STORAGE
    AS -->|calls| API

    style STORES fill:#4F46E5,color:#fff
    style US fill:#0891B2,color:#fff
    style AS fill:#0891B2,color:#fff
```

**Dependency rule:** Stores call `api/` and `storage/`. Screens call stores.
Screens never call `api/` or `storage/` directly — same SOLID rule as hooks.

---

## 5. Example 1 — UserStore

### What it owns

```mermaid
flowchart LR
    US[UserStore] --> U[user: User or null]
    US --> L[loading: boolean]
    US --> E[error: string or null]
    US --> DU[get displayUsername\ncomputed]
    US --> PL[get previousLogins\ncomputed]
    US --> LIN[login\naction]
    US --> LO[logout\naction]
    US --> RF[refresh\naction]

    style US fill:#4F46E5,color:#fff
```

### Implementation

```ts
// src/stores/UserStore.ts
import { makeAutoObservable, runInAction } from 'mobx';
import {
  getUser,
  incrementLoginCount,
  type User,
} from '../storage/userStorage';

class UserStore {
  user: User | null = null;
  loading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  // ── Actions ──────────────────────────────────────────────────────────────

  async login(username: string, password: string): Promise<boolean> {
    this.loading = true;
    this.error = null;
    try {
      const found = await getUser(username);
      if (!found || found.password !== password) {
        runInAction(() => {
          this.error = 'Invalid username or password.';
        });
        return false;
      }
      const updated = await incrementLoginCount(username);
      runInAction(() => {
        this.user = updated;
      });
      return true;
    } catch {
      runInAction(() => {
        this.error = 'Something went wrong.';
      });
      return false;
    } finally {
      runInAction(() => {
        this.loading = false;
      });
    }
  }

  async refresh() {
    if (!this.user) return;
    const updated = await getUser(this.user.username);
    runInAction(() => {
      this.user = updated;
    });
  }

  logout() {
    this.user = null;
    this.error = null;
  }

  // ── Computed ──────────────────────────────────────────────────────────────

  get displayUsername(): string {
    return this.user ? `@${this.user.username}` : '';
  }

  get previousLogins(): number {
    return this.user ? Math.max(0, this.user.loginCount - 1) : 0;
  }
}

export const userStore = new UserStore();
```

### Why `runInAction` inside async functions?

MobX requires that state mutations happen inside an action. When you `await`
something, execution leaves the action scope. `runInAction` creates a
one-shot action inline — use it for every `this.x = ...` that follows an
`await`.

```ts
// ❌ Wrong — mutation after await is outside action scope
async login() {
  const user = await getUser(username);
  this.user = user;   // MobX warning: not inside action
}

// ✅ Correct — wrap post-await mutations in runInAction
async login() {
  const user = await getUser(username);
  runInAction(() => {
    this.user = user;
  });
}
```

---

## 6. Example 2 — AnnouncementStore

### What it owns

```mermaid
flowchart LR
    AS[AnnouncementStore] --> M[message: string or null]
    AS --> V[visible: boolean]
    AS --> F[fetched: boolean\nguard - load once per session]
    AS --> LD[load\naction - fetch from API]
    AS --> DI[dismiss\naction - hide modal]

    style AS fill:#4F46E5,color:#fff
```

### Implementation

```ts
// src/stores/AnnouncementStore.ts
import { makeAutoObservable, runInAction } from 'mobx';
import { fetchAnnouncement } from '../api/announcementApi';

class AnnouncementStore {
  message: string | null = null;
  visible = false;
  fetched = false;

  constructor() {
    makeAutoObservable(this);
  }

  // ── Actions ──────────────────────────────────────────────────────────────

  async load() {
    if (this.fetched) return;   // only fetch once per app session
    try {
      const data = await fetchAnnouncement();
      runInAction(() => {
        this.fetched = true;
        if (data.showAlert) {
          this.message = data.message;
          this.visible = true;
        }
      });
    } catch {
      runInAction(() => {
        this.fetched = true;   // mark fetched even on error — don't retry
      });
    }
  }

  dismiss() {
    this.visible = false;
  }
}

export const announcementStore = new AnnouncementStore();
```

### The `fetched` guard

```mermaid
flowchart TD
    A[HomeScreen mounts] --> B{fetched?}
    B -->|No| C[Call fetchAnnouncement API]
    B -->|Yes| D[No-op - return immediately]
    C --> E{showAlert?}
    E -->|true| F[Set message + visible = true\nModal appears]
    E -->|false| G[fetched = true\nNo modal]
    C --> H{Error?}
    H -->|yes| I[fetched = true\nSilently ignored]

    style F fill:#E67E22,color:#fff
    style D fill:#27AE60,color:#fff
    style I fill:#E74C3C,color:#fff
```

Without `fetched`, navigating away and back to HomeScreen would trigger a
second API call and potentially show the modal again — exactly the bug
`useFocusEffect` vs `useEffect` was solving before.

---

## 7. Wiring Stores to Screens

### LoginScreen

```tsx
// src/screens/LoginScreen.tsx
import { observer } from 'mobx-react-lite';
import { userStore } from '../stores/UserStore';

const LoginScreen = observer(({ navigation }: Props) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
    const success = await userStore.login(username.trim(), password);
    if (success) {
      navigation.reset({
        index: 0,
        routes: [{ name: 'Home', params: { username: username.trim() } }],
      });
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView contentContainerStyle={styles.container}>
        {userStore.error ? (
          <Text style={styles.error}>{userStore.error}</Text>
        ) : null}
        <TextInput
          placeholder="Enter your username"
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          style={styles.input}
        />
        <TextInput
          placeholder="Enter your password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          style={styles.input}
        />
        <TouchableOpacity onPress={handleLogin} style={styles.button}>
          {userStore.loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.btnText}>Sign In</Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.navigate('Register')}>
          <Text>Register</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
});

export default LoginScreen;
```

### HomeScreen

```tsx
// src/screens/HomeScreen.tsx
import { observer } from 'mobx-react-lite';
import { useEffect } from 'react';
import { userStore } from '../stores/UserStore';
import { announcementStore } from '../stores/AnnouncementStore';

const HomeScreen = observer(() => {
  useEffect(() => {
    announcementStore.load();   // no-op if already fetched
  }, []);

  const { user, displayUsername, previousLogins } = userStore;

  if (!user) return null;

  return (
    <View style={styles.flex}>
      {/* Announcement modal */}
      <Modal
        visible={announcementStore.visible}
        transparent
        animationType="fade">
        {announcementStore.visible && announcementStore.message ? (
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Announcement</Text>
              <Text testID="announcement-message" style={styles.modalMessage}>
                {announcementStore.message}
              </Text>
              <TouchableOpacity
                testID="skip-btn"
                style={styles.skipBtn}
                onPress={() => announcementStore.dismiss()}>
                <Text style={styles.skipBtnText}>Skip</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
      </Modal>

      <ScrollView style={styles.container}>
        <Text>{displayUsername}</Text>
        <Text>{String(previousLogins)}</Text>
      </ScrollView>
    </View>
  );
});

export default HomeScreen;
```

### ProfileScreen — refresh after save

```tsx
// src/screens/ProfileScreen.tsx (relevant section)
import { observer } from 'mobx-react-lite';
import { userStore } from '../stores/UserStore';

const ProfileScreen = observer(({ navigation }: Props) => {
  const handleSave = async () => {
    await saveUser(updatedUser);
    await userStore.refresh();   // HomeScreen instantly reflects the change
    navigation.goBack();
  };
  // ...
});
```

---

## 8. Testing MobX Stores

Stores are plain TypeScript classes — test them directly without React.
No RNTL, no render, no fireEvent needed.

### UserStore tests

```ts
// __tests__/UserStore.test.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserStore } from '../src/stores/UserStore';
import { saveUser } from '../src/storage/userStorage';

// Create a fresh store instance per test — never share the singleton
let store: UserStore;

const mockUser = {
  username: 'testuser',
  name: 'Test User',
  email: 'test@example.com',
  password: 'pass123',
  loginCount: 2,
  country: 'Australia',
};

beforeEach(async () => {
  store = new UserStore();          // fresh instance
  await AsyncStorage.clear();
});

describe('UserStore — login', () => {
  it('sets user on successful login', async () => {
    await saveUser(mockUser);

    const success = await store.login('testuser', 'pass123');

    expect(success).toBe(true);
    expect(store.user?.username).toBe('testuser');
    expect(store.loading).toBe(false);
    expect(store.error).toBeNull();
  });

  it('sets error on wrong password', async () => {
    await saveUser(mockUser);

    const success = await store.login('testuser', 'wrongpass');

    expect(success).toBe(false);
    expect(store.user).toBeNull();
    expect(store.error).toBe('Invalid username or password.');
  });

  it('sets error on unknown user', async () => {
    const success = await store.login('nobody', 'pass123');

    expect(success).toBe(false);
    expect(store.error).toBe('Invalid username or password.');
  });
});

describe('UserStore — computed values', () => {
  it('displayUsername returns empty string when no user', () => {
    expect(store.displayUsername).toBe('');
  });

  it('displayUsername returns @username when logged in', async () => {
    await saveUser(mockUser);
    await store.login('testuser', 'pass123');

    expect(store.displayUsername).toBe('@testuser');
  });

  it('previousLogins is loginCount minus 1', async () => {
    await saveUser(mockUser);   // loginCount starts at 2
    await store.login('testuser', 'pass123');   // increments to 3

    expect(store.previousLogins).toBe(2);
  });
});

describe('UserStore — logout', () => {
  it('clears user and error on logout', async () => {
    await saveUser(mockUser);
    await store.login('testuser', 'pass123');
    store.logout();

    expect(store.user).toBeNull();
    expect(store.error).toBeNull();
  });
});
```

### AnnouncementStore tests

```ts
// __tests__/AnnouncementStore.test.ts
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { AnnouncementStore } from '../src/stores/AnnouncementStore';
import { ANNOUNCEMENT_URL } from '../src/api/announcementApi';

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

let store: AnnouncementStore;

beforeEach(() => {
  store = new AnnouncementStore();   // fresh instance — fetched = false
});

describe('AnnouncementStore — load', () => {
  it('shows the modal when showAlert is true', async () => {
    server.use(
      http.get(ANNOUNCEMENT_URL, () =>
        HttpResponse.json({ showAlert: true, message: 'Maintenance tonight.' }),
      ),
    );

    await store.load();

    expect(store.visible).toBe(true);
    expect(store.message).toBe('Maintenance tonight.');
    expect(store.fetched).toBe(true);
  });

  it('does not show modal when showAlert is false', async () => {
    server.use(
      http.get(ANNOUNCEMENT_URL, () =>
        HttpResponse.json({ showAlert: false, message: '' }),
      ),
    );

    await store.load();

    expect(store.visible).toBe(false);
    expect(store.message).toBeNull();
  });

  it('silently handles network errors', async () => {
    server.use(http.get(ANNOUNCEMENT_URL, () => HttpResponse.error()));

    await store.load();

    expect(store.visible).toBe(false);
    expect(store.fetched).toBe(true);   // guard still set — won't retry
  });

  it('does not fetch twice', async () => {
    let callCount = 0;
    server.use(
      http.get(ANNOUNCEMENT_URL, () => {
        callCount++;
        return HttpResponse.json({ showAlert: false, message: '' });
      }),
    );

    await store.load();
    await store.load();   // second call — should be no-op

    expect(callCount).toBe(1);
  });
});

describe('AnnouncementStore — dismiss', () => {
  it('hides the modal', async () => {
    server.use(
      http.get(ANNOUNCEMENT_URL, () =>
        HttpResponse.json({ showAlert: true, message: 'Hello.' }),
      ),
    );

    await store.load();
    expect(store.visible).toBe(true);

    store.dismiss();
    expect(store.visible).toBe(false);
    expect(store.message).toBe('Hello.');   // message kept, only visibility toggled
  });
});
```

> **Export the class separately for testing.** The singleton export
> (`export const userStore = new UserStore()`) is for the app. The class
> export (`export class UserStore`) is for tests so each test gets a
> fresh instance.

Update the store files to export both:

```ts
export class UserStore { ... }          // for tests
export const userStore = new UserStore(); // for the app
```

---

## 9. Testing Observer Components

Components that use stores via `observer()` are tested the same way as
before — mock the store module and control what it returns.

```ts
// __tests__/HomeScreen.test.tsx (MobX version)
import { announcementStore } from '../src/stores/AnnouncementStore';
import { userStore } from '../src/stores/UserStore';

// Mock both stores
jest.mock('../src/stores/UserStore');
jest.mock('../src/stores/AnnouncementStore');

beforeEach(() => {
  // Set up default observable values
  (userStore as any).user = mockUser;
  (userStore as any).displayUsername = '@testuser';
  (userStore as any).previousLogins = 2;

  (announcementStore as any).visible = false;
  (announcementStore as any).message = null;
  (announcementStore as any).load = jest.fn();
  (announcementStore as any).dismiss = jest.fn();
});

it('shows announcement modal when visible is true', () => {
  (announcementStore as any).visible = true;
  (announcementStore as any).message = 'Maintenance tonight.';

  render(<HomeScreen navigation={navigation} route={route} />);

  expect(screen.getByTestId('announcement-message')).toBeTruthy();
  expect(screen.getByText('Maintenance tonight.')).toBeTruthy();
});
```

---

## 10. SOLID Principles Applied

| Principle | How MobX stores apply it |
|---|---|
| **S — Single Responsibility** | `UserStore` only manages user auth state. `AnnouncementStore` only manages the announcement. Neither touches the other's data. |
| **O — Open/Closed** | Adding a `NotificationsStore` is a new file — existing stores are not modified. |
| **L — Liskov Substitution** | In tests, a fresh `new UserStore()` replaces the singleton — behaviour is identical. |
| **I — Interface Segregation** | `LoginScreen` only reads `user`, `loading`, `error` from the store. It doesn't receive unused store fields. |
| **D — Dependency Inversion** | Screens depend on the store abstraction (`userStore.login()`), not on `getUser()` or `incrementLoginCount()` directly. |

---

## 11. Common Errors

| Error | Cause | Fix |
|---|---|---|
| `[MobX] Since strict-mode is enabled...` | Mutating state outside an action | Wrap the mutation in `runInAction(() => { ... })` |
| Component does not re-render on state change | Forgot `observer()` on the component | Wrap component: `export default observer(MyScreen)` |
| `makeAutoObservable` called after state already read | Store accessed before constructor completes | Always call `makeAutoObservable(this)` as the first line of the constructor |
| All tests share state between cases | Using the exported singleton in tests | Export the class separately; create `new UserStore()` in `beforeEach` |
| `runInAction` is not a function | Wrong import | `import { runInAction } from 'mobx'` — not from `mobx-react-lite` |

---

## 12. Quick Reference

```mermaid
flowchart LR
    A[Change .env bundle ID] --> B[bash scripts/sync-env.sh]
    B --> C[npm run ios]

    D[Add a new store] --> E[Create src/stores/NewStore.ts]
    E --> F[makeAutoObservable in constructor]
    F --> G[Export class AND singleton]
    G --> H[Import singleton in screens]
    H --> I[Wrap screens with observer]

    J[Write store tests] --> K[Import the class not the singleton]
    K --> L[new Store in beforeEach]
    L --> M[Test actions and computed directly]
```

### Store boilerplate template

```ts
// src/stores/MyStore.ts
import { makeAutoObservable, runInAction } from 'mobx';

export class MyStore {
  // ── State ─────────────────────────────────────────────────────────────────
  data: MyType | null = null;
  loading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  // ── Actions ───────────────────────────────────────────────────────────────
  async fetchData() {
    this.loading = true;
    this.error = null;
    try {
      const result = await someApiCall();
      runInAction(() => {
        this.data = result;
      });
    } catch (e) {
      runInAction(() => {
        this.error = e instanceof Error ? e.message : 'Failed';
      });
    } finally {
      runInAction(() => {
        this.loading = false;
      });
    }
  }

  reset() {
    this.data = null;
    this.error = null;
  }

  // ── Computed ──────────────────────────────────────────────────────────────
  get hasData(): boolean {
    return this.data !== null;
  }
}

export const myStore = new MyStore();
```

### Selector quick reference

```ts
// Reading in a component — always inside observer()
const { data, loading, error } = myStore;

// Calling an action
myStore.fetchData();

// Computed value (reads like a property, not a function)
myStore.hasData   // ✅
myStore.hasData() // ❌ — computed is a getter, not a method
```
