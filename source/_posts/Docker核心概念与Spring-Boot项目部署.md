---
title: Docker核心概念与Spring Boot项目部署
date: 2026-12-22 18:39:58
collection: Docker教程
collection_order:
categories:
  - 技术教程
tags:
  - Docker
---



## 1. 先理解四个核心概念

| 概念              | 含义                 | 可以怎么理解                       |
| ----------------- | -------------------- | ---------------------------------- |
| Docker            | 容器化平台           | 管理镜像、容器、网络和数据卷的工具 |
| Image（镜像）     | 创建容器所使用的模板 | 类似软件安装包或模板               |
| Container（容器） | 镜像启动后的运行实例 | 一个正在运行的程序实例             |
| Volume（数据卷）  | 用于持久化保存数据   | 独立于容器生命周期的数据存储       |
| Network（网络）   | 连接容器的虚拟网络   | 容器之间通信所使用的网络           |

**核心关系：一个 Image 可以创建多个 Container。**

例如：

```text
springboot:1.0（一个 Image）
       |
       +------ Container A
       |
       +------ Container B
       |
       +------ Container C
```

多个容器可以运行同一份应用镜像，但它们是相互独立的运行实例。

---

## 2. IP 和端口：最重要的区别

理解 IP 和端口时，要区分：

1. 宿主机（Host）：真正安装 Docker 的电脑或服务器。
2. 容器内部网络：容器连接到的 Docker 网络。
3. 端口映射：把宿主机端口转发到容器内部端口。

假设同一台宿主机上有两个 Spring Boot 容器：

```text
宿主机：192.168.1.100

Container A：172.18.0.2，内部端口 8080
Container B：172.18.0.3，内部端口 8080
```

两个容器的内部 IP 通常不同，但内部端口可以相同，因为它们有各自独立的网络空间。

可以这样映射端口：

```bash
docker run -d -p 8081:8080 springboot:1.0
docker run -d -p 8082:8080 springboot:1.0
```

端口映射格式：

```text
-p 宿主机端口:容器内部端口
```

访问关系：

| 访问地址           | 实际到达位置        |
| ------------------ | ------------------- |
| 192.168.1.100:8081 | Container A 的 8080 |
| 192.168.1.100:8082 | Container B 的 8080 |

同一台宿主机上，通常不能让两个容器同时绑定同一个宿主机 IP 的同一个端口；但不同容器内部都可以监听 8080。

### 容器之间怎么访问？

同一个 Docker 网络中的容器，通常可以通过服务名或容器名访问，而不必手动记 IP。

例如：

```text
Spring Boot → mysql:3306
Spring Boot → redis:6379
Spring Boot → rabbitmq:5672
```

这里的 `mysql`、`redis`、`rabbitmq` 是 Docker Compose 服务名。Docker 的内部 DNS 会将服务名解析到对应容器。

因此，应用配置通常更适合写服务名，而不是写死容器 IP：

```yaml
spring:
  datasource:
    url: jdbc:mysql://mysql:3306/test
    username: root
    password: ${DB_PASSWORD}
```

注意：容器 IP 可能因重建、网络变化而改变；服务名更适合容器间通信。

---

## 3. Spring Boot 多实例与数据库的关系

### 常见架构：多个应用容器，共用一个数据库

```text
                 用户请求
                    |
               NGINX / Gateway
                    |
             +------+------+
             |             |
        Spring Boot A  Spring Boot B
             |             |
             +------+------+
                    |
                MySQL
                    |
               MySQL Volume
```

例如：

- Spring Boot A：一个容器，内部端口 8080。
- Spring Boot B：另一个容器，内部端口 8080。
- MySQL：一个数据库容器，内部端口 3306。
- 两个 Spring Boot 实例都连接同一个 MySQL 服务。

此时：

- 两个 Spring Boot 容器的 IP 不同。
- 它们的内部端口可以相同，例如都是 8080。
- 它们访问同一个 MySQL，因此数据库服务地址和端口相同，例如 `mysql:3306`。
- 两个应用实例读写的是同一套数据库数据。

### 不常见的做法：每个应用实例配一个独立数据库

```text
Spring Boot A → MySQL A
Spring Boot B → MySQL B
```

两个数据库的数据彼此独立，除非另外设计数据同步机制。普通应用负载均衡通常不这样部署，否则请求被分配到不同实例时，可能读到不同数据。

---

## 4. Image、Container 和 Volume 的数量关系

例如，在同一台 Docker Host 上：

```bash
docker pull mysql:8.0

docker run -d --name mysql-a mysql:8.0
docker run -d --name mysql-b mysql:8.0
```

这表示：

- 本机有一份 `mysql:8.0` 镜像即可。
- 可以用这份镜像创建多个 MySQL 容器。
- 每个容器是独立运行的 MySQL 实例。
- 每个实例可以使用不同的数据卷。

如果部署在不同服务器上，每台服务器都需要能够获得对应镜像，可以分别拉取，也可以从镜像仓库获取。

### 每个数据库容器使用自己的 Volume

```yaml
services:
  mysql-a:
    image: mysql:8.0
    volumes:
      - mysql-data-a:/var/lib/mysql

  mysql-b:
    image: mysql:8.0
    volumes:
      - mysql-data-b:/var/lib/mysql

volumes:
  mysql-data-a:
  mysql-data-b:
```

两个数据库的数据分别保存，互不相同。

**不要让两个独立的 MySQL 实例同时直接操作同一个数据目录。** 这样可能造成数据损坏。

普通 Spring Boot 集群更常见的方式是：

```text
Spring Boot A ──┐
                ├── MySQL Container ── Volume
Spring Boot B ──┘
```

也就是多个应用容器共用一个数据库服务，由数据库容器挂载持久化数据卷。

---

## 5. NGINX、Spring Boot、MySQL、Redis、MQ 应该放在几个容器？

通常推荐：**一个主要服务运行在一个独立容器中**。

例如：

| 服务              | 常见职责                           | 容器                                  |
| ----------------- | ---------------------------------- | ------------------------------------- |
| NGINX             | 反向代理、静态资源、负载均衡       | NGINX Container                       |
| Spring Boot       | 业务逻辑、接口处理                 | Spring Boot Container（可有多个实例） |
| MySQL             | 关系型数据库                       | MySQL Container                       |
| Redis             | 缓存、部分场景下的会话或分布式数据 | Redis Container                       |
| MQ（如 RabbitMQ） | 消息收发与异步处理                 | MQ Container                          |

一个项目不等于一个容器。一个项目可以由多个容器组成。

### 它们如何组合？

通过 **Docker Network（网络）** 通信，通过 **Docker Compose** 统一编排。

可以把 Docker Network 理解成一个局域网：容器加入同一个网络后，可以使用服务名访问彼此。

示例：

| 调用方      | 被调用服务  | 地址示例        |
| ----------- | ----------- | --------------- |
| NGINX       | Spring Boot | `app:8080`      |
| Spring Boot | MySQL       | `mysql:3306`    |
| Spring Boot | Redis       | `redis:6379`    |
| Spring Boot | RabbitMQ    | `rabbitmq:5672` |

---

## 6. Dockerfile 和 Docker Compose 的区别

- **Dockerfile**：描述如何构建某个应用的镜像。例如，如何把 Spring Boot 的 JAR 包打成镜像。
- **docker-compose.yml**：描述一个项目需要哪些服务、使用哪些镜像、端口如何映射、网络和数据卷如何配置，以及服务之间的关系。

一个简化的 `docker-compose.yml` 示例：

```yaml
services:
  # NGINX：对外提供 HTTP 入口
  nginx:
    image: nginx:latest
    ports:
      - "80:80"              # 宿主机 80 → 容器 80
    depends_on:
      - app
    networks:
      - app-network

  # Spring Boot：业务应用
  app:
    build: ./app             # 使用 ./app 中的 Dockerfile 构建镜像
    # 容器间通信可使用 app:8080
    depends_on:
      - mysql
      - redis
      - rabbitmq
    networks:
      - app-network

  # MySQL：业务数据库
  mysql:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: ${DB_PASSWORD}
      MYSQL_DATABASE: test
    volumes:
      - mysql-data:/var/lib/mysql
    networks:
      - app-network

  # Redis：缓存
  redis:
    image: redis:7
    networks:
      - app-network

  # RabbitMQ：消息队列
  rabbitmq:
    image: rabbitmq:4-management
    networks:
      - app-network

networks:
  app-network:

volumes:
  mysql-data:
```

启动：

```bash
docker compose up -d
```

查看容器：

```bash
docker compose ps
```

查看日志：

```bash
docker compose logs -f
```

停止并删除 Compose 创建的容器和网络：

```bash
docker compose down
```

通常 `docker compose down` 不会删除命名数据卷。若额外使用 `docker compose down -v`，则会删除 Compose 声明的命名卷，可能导致持久化数据丢失，使用前要确认。

> 以上 Compose 是入门示意。生产环境还应补充健康检查、密钥管理、资源限制、备份、日志管理等；`depends_on` 本身不保证依赖服务已经完全就绪。

---

## 7. 单机部署和多机集群

### 单机部署

一台服务器运行一个 Spring Boot 实例和数据库：

```text
一台服务器
├── Spring Boot Container
└── MySQL Container
```

### 单机多容器负载均衡

一台服务器运行 NGINX、多个 Spring Boot 实例和一个数据库：

```text
一台服务器
├── NGINX Container
├── Spring Boot A Container
├── Spring Boot B Container
└── MySQL Container
```

这属于单机上的多实例部署，不等于多台服务器组成的集群。

### 多机部署

```text
负载均衡入口
      |
  +---+---+
  |       |
服务器 A  服务器 B
  |       |
App A    App B
  |       |
  +---+---+
      |
  共享数据库服务
```

多机部署还需要考虑跨主机网络、服务发现、负载均衡、数据库高可用等问题。单机 Docker 网络中的容器 IP 不应直接当作跨服务器通用地址。

---

## 8. Gateway 是不是 NGINX？

**不一定。Gateway 是“网关”这一角色或服务名称，不代表它一定使用 NGINX。**

常见情况：

### 方案 A：NGINX 作为入口

```text
用户 → NGINX → Spring Boot
```

NGINX 常用于反向代理、静态资源服务和负载均衡。

### 方案 B：Spring Cloud Gateway 作为入口

```text
用户 → Spring Cloud Gateway → Spring Boot 服务
```

Spring Cloud Gateway 通常本身也是一个 Spring Boot 应用，可以独立运行在一个容器中，负责路由、鉴权、限流等。

### 如何判断项目中的 gateway 是什么？

先看 `docker-compose.yml`：

```yaml
services:
  gateway:
    image: nginx:latest
```

这表示使用 NGINX 镜像。

如果是：

```yaml
services:
  gateway:
    build: ./gateway
```

则需要继续检查 `./gateway/Dockerfile` 和项目依赖。

如果 gateway 对应的 Maven 项目依赖中有：

```xml
<dependency>
    <groupId>org.springframework.cloud</groupId>
    <artifactId>spring-cloud-starter-gateway</artifactId>
</dependency>
```

那么它很可能是 Spring Cloud Gateway。

---

## 9. 最后记住这些结论

1. 一个 Image 可以创建多个 Container。
2. 同一个 Docker 网络中的不同 Container 通常有不同的内部 IP。
3. 不同 Container 可以监听相同的内部端口，例如都监听 8080。
4. 同一台宿主机上，不能让两个容器同时占用同一个宿主机 IP 的同一个端口。
5. 容器之间通常通过 Docker Compose 服务名通信，例如 `mysql:3306`，不必写死 IP。
6. 多个 Spring Boot 容器通常可以共用一个 MySQL 容器。
7. MySQL 容器通常挂载自己的 Volume，保存持久化数据。
8. NGINX、Gateway、Spring Boot、MySQL、Redis、MQ 通常分别运行在独立容器中。
9. Docker Network 负责容器间通信；Docker Compose 负责把多个服务组织、配置和启动起来。
10. `gateway` 是服务角色或名称，不等于 NGINX；需要看镜像、Dockerfile 和项目依赖才能判断具体实现。
