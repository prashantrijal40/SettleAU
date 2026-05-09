import json

with open('task-def.json', 'r') as f:
    data = json.load(f)

td = data['taskDefinition']

# Clean up fields not accepted by register-task-definition
for key in ['taskDefinitionArn', 'revision', 'status', 'requiresAttributes', 'compatibilities', 'registeredAt']:
    td.pop(key, None)

# Update taskRoleArn
td['taskRoleArn'] = 'arn:aws:iam::132769311116:role/SettleAUTaskRole'

# Process container definitions
container = td['containerDefinitions'][0]

# Keys to move to secrets
secret_keys = ['AWS_SECRET_ACCESS_KEY', 'SENDGRID_API_KEY', 'SECRET_KEY', 'AWS_ACCESS_KEY_ID', 'DB_PASSWORD']

# Additional secrets that were added to Secrets Manager
# GOOGLE_CLIENT_SECRET, FACEBOOK_APP_SECRET
secrets_arn = "arn:aws:secretsmanager:ap-southeast-2:132769311116:secret:settleau/production/backend-Qi6LV8"

new_env = []
for env in container.get('environment', []):
    if env['name'] not in secret_keys:
        new_env.append(env)

container['environment'] = new_env

container['secrets'] = [
    {"name": "SECRET_KEY", "valueFrom": f"{secrets_arn}:SECRET_KEY::"},
    {"name": "SENDGRID_API_KEY", "valueFrom": f"{secrets_arn}:SENDGRID_API_KEY::"},
    {"name": "DB_PASSWORD", "valueFrom": f"{secrets_arn}:DB_PASSWORD::"},
    {"name": "GOOGLE_CLIENT_SECRET", "valueFrom": f"{secrets_arn}:GOOGLE_CLIENT_SECRET::"},
    {"name": "FACEBOOK_APP_SECRET", "valueFrom": f"{secrets_arn}:FACEBOOK_APP_SECRET::"}
]

with open('new-task-def.json', 'w') as f:
    json.dump(td, f, indent=4)
