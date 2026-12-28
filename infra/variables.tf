variable "region" {
  type    = string
  default = "ap-south-1"
}

variable "name" {
  type    = string
  default = "threadflank"
}

variable "instance_type" {
  description = "x86 only: CD builds linux/amd64 images"
  type        = string
  default     = "t3.small"
}

variable "deploy_public_key" {
  description = "SSH public key CD uses to reach the deploy user"
  type        = string
}

variable "ssh_cidrs" {
  description = "Who may reach port 22. GitHub-hosted runners have no fixed addresses, so CD needs it open; logins are key only"
  type        = list(string)
  default     = ["0.0.0.0/0"]
}

variable "use_rds_url" {
  description = "Point the app at the RDS instance built here. Set false to keep an external database and store DATABASE_URL in SSM yourself"
  type        = bool
  default     = true
}

variable "keep_data_on_destroy" {
  description = "Turn on for real data: blocks deleting the database and takes a final snapshot"
  type        = bool
  default     = false
}

variable "alert_email" {
  description = "Where the budget alert goes"
  type        = string
}

variable "monthly_budget_usd" {
  type    = number
  default = 10
}

variable "github_repo" {
  type    = string
  default = "karan-singh12/Threadflank.ai-backend"
}

variable "state_bucket" {
  description = "Same bucket the bootstrap stack created; the CI plan role needs access to it"
  type        = string
}
